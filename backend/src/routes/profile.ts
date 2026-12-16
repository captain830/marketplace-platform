import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth } from '../middleware/auth';
import { ok, fail } from '../utils/http';

const router = Router();
router.use(requireAuth);

// GET /api/profile
router.get('/', async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('profiles')
    .select('*')
    .eq('id', req.user!.id)
    .single();

  if (error) return fail(res, error.message, 500);
  return ok(res, data);
});

// PATCH /api/profile
const profileSchema = z.object({
  full_name: z.string().min(1).max(120).optional(),
  phone: z.string().max(20).optional().or(z.literal('')),
  avatar_url: z.string().url().optional().or(z.literal('')),
});

router.patch('/', async (req, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, JSON.stringify(parsed.error.flatten().fieldErrors), 400);

  const { error } = await supabaseAdmin
    .from('profiles')
    .update(parsed.data)
    .eq('id', req.user!.id);

  if (error) return fail(res, error.message, 500);
  return ok(res, { updated: true });
});

// GET /api/profile/addresses
router.get('/addresses', async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('addresses')
    .select('*')
    .eq('user_id', req.user!.id)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) return fail(res, error.message, 500);
  return ok(res, data ?? []);
});

const addressSchema = z.object({
  label: z.string().max(60).default('Home'),
  full_name: z.string().min(2).max(120),
  phone: z.string().min(7).max(20),
  line1: z.string().min(3).max(200),
  line2: z.string().max(200).optional().or(z.literal('')),
  city: z.string().min(1).max(80),
  county: z.string().max(80).optional().or(z.literal('')),
  postal_code: z.string().max(20).optional().or(z.literal('')),
  country: z.string().max(80).default('Kenya'),
  is_default: z.boolean().optional(),
});

router.post('/addresses', async (req, res) => {
  const parsed = addressSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, JSON.stringify(parsed.error.flatten().fieldErrors), 400);

  // If is_default, clear other defaults
  if (parsed.data.is_default) {
    await supabaseAdmin
      .from('addresses')
      .update({ is_default: false })
      .eq('user_id', req.user!.id);
  }

  const { data, error } = await supabaseAdmin
    .from('addresses')
    .insert({ ...parsed.data, user_id: req.user!.id })
    .select('*')
    .single();

  if (error) return fail(res, error.message, 500);
  return ok(res, { address: data }, 201);
});

router.patch('/addresses/:id', async (req, res) => {
  const parsed = addressSchema.partial().safeParse(req.body);
  if (!parsed.success) return fail(res, JSON.stringify(parsed.error.flatten().fieldErrors), 400);

  if (parsed.data.is_default) {
    await supabaseAdmin
      .from('addresses')
      .update({ is_default: false })
      .eq('user_id', req.user!.id);
  }

  const { error } = await supabaseAdmin
    .from('addresses')
    .update(parsed.data)
    .eq('id', req.params.id)
    .eq('user_id', req.user!.id);

  if (error) return fail(res, error.message, 500);
  return ok(res, { updated: true });
});

router.delete('/addresses/:id', async (req, res) => {
  const { error } = await supabaseAdmin
    .from('addresses')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', req.user!.id);

  if (error) return fail(res, error.message, 500);
  return ok(res, { deleted: true });
});

export default router;