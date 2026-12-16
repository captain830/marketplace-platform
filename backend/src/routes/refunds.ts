import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth, requireRole } from '../middleware/auth';
import { ok, fail } from '../utils/http';

const router = Router();
router.use(requireAuth);

const createSchema = z.object({
  order_id: z.string().uuid(),
  amount: z.coerce.number().positive(),
  reason: z.string().min(5).max(1000),
});

router.post('/', async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, JSON.stringify(parsed.error.flatten().fieldErrors), 400);

  const { data: order } = await supabaseAdmin
    .from('orders')
    .select('id, customer_id, total, status')
    .eq('id', parsed.data.order_id)
    .maybeSingle();

  if (!order) return fail(res, 'Order not found', 404);
  if (order.customer_id !== req.user!.id) return fail(res, 'Not your order', 403);
  if (!['paid', 'completed'].includes(order.status)) {
    return fail(res, 'Order cannot be refunded', 400);
  }
  if (parsed.data.amount > Number(order.total)) {
    return fail(res, 'Refund amount exceeds order total', 400);
  }

  const { data, error } = await supabaseAdmin
    .from('refunds')
    .insert({
      order_id: order.id,
      user_id: req.user!.id,
      amount: parsed.data.amount,
      reason: parsed.data.reason,
      status: 'pending',
    })
    .select('*')
    .single();

  if (error) return fail(res, error.message, 500);
  return ok(res, { refund: data }, 201);
});

router.get('/me', async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('refunds')
    .select('*, order:orders ( order_number, total )')
    .eq('user_id', req.user!.id)
    .order('created_at', { ascending: false });

  if (error) return fail(res, error.message, 500);
  return ok(res, data ?? []);
});

router.get('/admin/all', requireRole('super_admin', 'admin'), async (req, res) => {
  const status = (req.query.status as string) || 'pending';
  let q = supabaseAdmin
    .from('refunds')
    .select('*, order:orders ( order_number ), user:profiles ( email )')
    .order('created_at', { ascending: false });

  if (status !== 'all') q = q.eq('status', status);
  const { data, error } = await q;
  if (error) return fail(res, error.message, 500);
  return ok(res, data ?? []);
});

router.post('/admin/:id/approve', requireRole('super_admin', 'admin'), async (req, res) => {
  const { data: refund } = await supabaseAdmin
    .from('refunds')
    .select('*')
    .eq('id', req.params.id)
    .maybeSingle();

  if (!refund) return fail(res, 'Refund not found', 404);

  await supabaseAdmin
    .from('refunds')
    .update({
      status: 'approved',
      reviewed_by: req.user!.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', refund.id);

  return ok(res, { approved: true });
});

router.post('/admin/:id/reject', requireRole('super_admin', 'admin'), async (req, res) => {
  const reason = (req.body?.reason as string) || 'Rejected by admin';

  const { data: refund } = await supabaseAdmin
    .from('refunds')
    .select('*')
    .eq('id', req.params.id)
    .maybeSingle();

  if (!refund) return fail(res, 'Refund not found', 404);

  await supabaseAdmin
    .from('refunds')
    .update({
      status: 'rejected',
      admin_notes: reason,
      reviewed_by: req.user!.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', refund.id);

  return ok(res, { rejected: true });
});

export default router;