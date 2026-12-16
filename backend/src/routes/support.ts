import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth, requireRole } from '../middleware/auth';
import { ok, fail, parsePagination } from '../utils/http';

const router = Router();
router.use(requireAuth);

const createSchema = z.object({
  subject: z.string().min(3).max(200),
  category: z
    .enum(['general', 'order', 'payment', 'refund', 'vendor', 'account', 'other'])
    .default('general'),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
  order_id: z.string().uuid().optional().nullable(),
  message: z.string().min(5).max(4000),
});

// GET /api/support — my tickets
router.get('/', async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('support_tickets')
    .select('*, order:orders ( order_number )')
    .eq('user_id', req.user!.id)
    .order('created_at', { ascending: false });

  if (error) return fail(res, error.message, 500);
  return ok(res, data ?? []);
});

// POST /api/support — create ticket
router.post('/', async (req, res) => {
  console.log('[support POST] body:', JSON.stringify(req.body));
  console.log('[support POST] user:', req.user);

  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    console.error('[support POST] validation:', parsed.error.flatten());
    return fail(res, JSON.stringify(parsed.error.flatten().fieldErrors), 400);
  }

  // Generate number via RPC (fallback to timestamp if RPC fails)
  const { data: numData, error: numErr } = await supabaseAdmin.rpc('generate_ticket_number');
  if (numErr) console.warn('[support POST] ticket number RPC failed:', numErr);
  const ticketNumber = (numData as string) || `TKT-${Date.now()}`;

  const { data: ticket, error } = await supabaseAdmin
    .from('support_tickets')
    .insert({
      ticket_number: ticketNumber,
      user_id: req.user!.id,
      order_id: parsed.data.order_id ?? null,
      subject: parsed.data.subject,
      category: parsed.data.category,
      priority: parsed.data.priority,
    })
    .select('*')
    .single();

  if (error || !ticket) {
    console.error('[support POST] ticket insert error:', error);
    return fail(res, error?.message ?? 'Could not create ticket', 500);
  }

  const { error: msgErr } = await supabaseAdmin.from('support_messages').insert({
    ticket_id: ticket.id,
    sender_id: req.user!.id,
    sender_role: req.user!.role,
    message: parsed.data.message,
  });

  if (msgErr) {
    console.error('[support POST] message insert error:', msgErr);
    return fail(res, msgErr.message, 500);
  }

  return ok(res, { ticket }, 201);
});

// GET /api/support/:id
router.get('/:id', async (req, res) => {
  const { data: ticket, error } = await supabaseAdmin
    .from('support_tickets')
    .select('*, order:orders ( id, order_number )')
    .eq('id', req.params.id)
    .maybeSingle();

  if (error) return fail(res, error.message, 500);
  if (!ticket) return fail(res, 'Ticket not found', 404);

  const isAdmin = ['admin', 'super_admin'].includes(req.user!.role);
  if (ticket.user_id !== req.user!.id && !isAdmin) return fail(res, 'Access denied', 403);

  const { data: messages } = await supabaseAdmin
    .from('support_messages')
    .select('*, sender:profiles ( full_name, email )')
    .eq('ticket_id', ticket.id)
    .eq('is_internal', false)
    .order('created_at', { ascending: true });

  return ok(res, { ticket, messages: messages ?? [] });
});

// POST /api/support/:id/messages
const msgSchema = z.object({ message: z.string().min(1).max(4000) });

router.post('/:id/messages', async (req, res) => {
  const parsed = msgSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 'Invalid message', 400);

  const { data: ticket } = await supabaseAdmin
    .from('support_tickets')
    .select('id, user_id, status')
    .eq('id', req.params.id)
    .maybeSingle();

  if (!ticket) return fail(res, 'Ticket not found', 404);

  const isAdmin = ['admin', 'super_admin'].includes(req.user!.role);
  if (ticket.user_id !== req.user!.id && !isAdmin) return fail(res, 'Access denied', 403);

  const { data: msg, error } = await supabaseAdmin
    .from('support_messages')
    .insert({
      ticket_id: ticket.id,
      sender_id: req.user!.id,
      sender_role: req.user!.role,
      message: parsed.data.message,
    })
    .select('*')
    .single();

  if (error) return fail(res, error.message, 500);

  // Update ticket status: admin reply → in_progress; user reply on resolved → open
  if (isAdmin && ticket.status === 'open') {
    await supabaseAdmin
      .from('support_tickets')
      .update({ status: 'in_progress' })
      .eq('id', ticket.id);
  } else if (!isAdmin && ticket.status === 'resolved') {
    await supabaseAdmin
      .from('support_tickets')
      .update({ status: 'open' })
      .eq('id', ticket.id);
  }

  return ok(res, { message: msg }, 201);
});

// ADMIN: list all tickets
router.get('/admin/all', requireRole('super_admin', 'admin'), async (req, res) => {
  const status = (req.query.status as string) || 'open';
  const { from, to, page, limit } = parsePagination(req.query as any);

  let q = supabaseAdmin
    .from('support_tickets')
    .select('*, user:profiles ( email, full_name )', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (status !== 'all') q = q.eq('status', status);

  const { data, error, count } = await q;
  if (error) return fail(res, error.message, 500);
  return ok(res, { items: data ?? [], page, limit, total: count ?? 0 });
});

// ADMIN: update ticket status
router.patch('/admin/:id/status', requireRole('super_admin', 'admin'), async (req, res) => {
  const status = req.body?.status;
  if (!['open', 'in_progress', 'resolved', 'closed'].includes(status)) {
    return fail(res, 'Invalid status', 400);
  }
  const { error } = await supabaseAdmin
    .from('support_tickets')
    .update({ status })
    .eq('id', req.params.id);
  if (error) return fail(res, error.message, 500);
  return ok(res, { updated: true });
});

export default router;