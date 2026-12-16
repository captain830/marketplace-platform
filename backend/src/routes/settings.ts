import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth, requireRole } from '../middleware/auth';
import { ok, fail, parsePagination } from '../utils/http';

const router = Router();

// PUBLIC: get platform settings (branding + currency)
router.get('/public', async (_req, res) => {
  const { data } = await supabaseAdmin
    .from('platform_settings')
    .select('marketplace_name, currency, support_email, support_phone')
    .eq('id', 'default')
    .single();

  return ok(res, data);
});

// ADMIN: full settings
router.get('/', requireAuth, requireRole('super_admin', 'admin'), async (_req, res) => {
  const { data, error } = await supabaseAdmin
    .from('platform_settings')
    .select('*')
    .eq('id', 'default')
    .single();

  if (error) return fail(res, error.message, 500);
  return ok(res, data);
});

const settingsSchema = z.object({
  marketplace_name: z.string().min(1).max(120).optional(),
  default_commission_rate: z.coerce.number().min(0).max(100).optional(),
  currency: z.string().max(5).optional(),
  tax_rate: z.coerce.number().min(0).max(100).optional(),
  min_withdrawal_amount: z.coerce.number().min(0).optional(),
  withdrawal_fee: z.coerce.number().min(0).optional(),
  support_email: z.string().email().optional().or(z.literal('')),
  support_phone: z.string().max(30).optional().or(z.literal('')),
});

router.patch('/', requireAuth, requireRole('super_admin', 'admin'), async (req, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, JSON.stringify(parsed.error.flatten().fieldErrors), 400);

  const { error } = await supabaseAdmin
    .from('platform_settings')
    .update(parsed.data)
    .eq('id', 'default');

  if (error) return fail(res, error.message, 500);
  return ok(res, { updated: true });
});

// ADMIN: users list
router.get('/users', requireAuth, requireRole('super_admin', 'admin'), async (req, res) => {
  const { from, to, page, limit } = parsePagination(req.query as any);
  const q = (req.query.q as string) || '';

  let query = supabaseAdmin
    .from('profiles')
    .select('id, email, full_name, phone, role, is_active, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (q) query = query.or(`email.ilike.%${q}%,full_name.ilike.%${q}%`);

  const { data, error, count } = await query;
  if (error) return fail(res, error.message, 500);
  return ok(res, { items: data ?? [], page, limit, total: count ?? 0 });
});

// ADMIN: toggle user active
router.post('/users/:id/toggle', requireAuth, requireRole('super_admin', 'admin'), async (req, res) => {
  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('is_active')
    .eq('id', req.params.id)
    .maybeSingle();

  if (!profile) return fail(res, 'User not found', 404);

  await supabaseAdmin
    .from('profiles')
    .update({ is_active: !profile.is_active })
    .eq('id', req.params.id);

  return ok(res, { is_active: !profile.is_active });
});

export default router;