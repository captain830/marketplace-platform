import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth, requireRole } from '../middleware/auth';
import { ok, fail } from '../utils/http';

const router = Router();
router.use(requireAuth);

const createSchema = z.object({
  order_id: z.string().uuid(),
  reason: z.string().min(3).max(200),
  description: z.string().min(10).max(4000),
});

router.post('/', async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, JSON.stringify(parsed.error.flatten().fieldErrors), 400);

  const { data: order } = await supabaseAdmin
    .from('orders')
    .select('id, customer_id')
    .eq('id', parsed.data.order_id)
    .maybeSingle();

  if (!order || order.customer_id !== req.user!.id) {
    return fail(res, 'Order not found', 404);
  }

  const { data, error } = await supabaseAdmin
    .from('disputes')
    .insert({
      order_id: order.id,
      user_id: req.user!.id,
      reason: parsed.data.reason,
      description: parsed.data.description,
      status: 'open',
    })
    .select('*')
    .single();

  if (error) return fail(res, error.message, 500);
  return ok(res, { dispute: data }, 201);
});

router.get('/me', async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('disputes')
    .select('*, order:orders ( order_number )')
    .eq('user_id', req.user!.id)
    .order('created_at', { ascending: false });

  if (error) return fail(res, error.message, 500);
  return ok(res, data ?? []);
});

router.get('/admin/all', requireRole('super_admin', 'admin'), async (req, res) => {
  const status = (req.query.status as string) || 'open';
  let q = supabaseAdmin
    .from('disputes')
    .select('*, order:orders ( order_number ), user:profiles ( email )')
    .order('created_at', { ascending: false });

  if (status !== 'all') q = q.eq('status', status);
  const { data, error } = await q;
  if (error) return fail(res, error.message, 500);
  return ok(res, data ?? []);
});

const resolveSchema = z.object({
  resolution: z.enum(['refund_full', 'refund_partial', 'reject', 'replacement', 'split']),
  refund_amount: z.coerce.number().min(0).optional(),
  notes: z.string().max(2000).optional(),
});

router.post('/admin/:id/resolve', requireRole('super_admin', 'admin'), async (req, res) => {
  const parsed = resolveSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 'Invalid resolution', 400);

  const { error } = await supabaseAdmin
    .from('disputes')
    .update({
      status: 'resolved',
      resolution: parsed.data.resolution,
      refund_amount: parsed.data.refund_amount ?? null,
      resolved_by: req.user!.id,
      resolved_at: new Date().toISOString(),
    })
    .eq('id', req.params.id);

  if (error) return fail(res, error.message, 500);
  return ok(res, { resolved: true });
});

export default router;