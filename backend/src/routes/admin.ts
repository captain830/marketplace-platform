import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth, requireRole } from '../middleware/auth';
import { ok, fail } from '../utils/http';

const router = Router();
router.use(requireAuth, requireRole('super_admin', 'admin'));

// GET /api/admin/vendors — list vendor applications
router.get('/vendors', async (req, res) => {
  const status = (req.query.status as string | undefined) ?? 'pending';

  let q = supabaseAdmin
    .from('vendors')
    .select(
      `
      id, business_name, business_email, business_phone, description, status,
      rejection_reason, created_at, user_id,
      user:profiles ( id, email, full_name, phone ),
      store:stores ( id, name, slug, status, city ),
      documents:vendor_documents ( id, doc_type, file_url, status )
      `
    )
    .order('created_at', { ascending: false });

  if (status !== 'all') q = q.eq('status', status);

  const { data, error } = await q;
  if (error) return fail(res, error.message, 500);

  const items = (data ?? []).map((v: any) => ({
    ...v,
    user: Array.isArray(v.user) ? v.user[0] : v.user,
    store: Array.isArray(v.store) ? v.store[0] : v.store,
    documents: v.documents ?? [],
  }));

  return ok(res, items);
});

// POST /api/admin/vendors/:id/approve
router.post('/vendors/:id/approve', async (req, res) => {
  const { error } = await supabaseAdmin.rpc('approve_vendor', {
    p_vendor_id: req.params.id,
  });
  if (error) return fail(res, error.message, 500);
  return ok(res, { approved: true });
});

const rejectSchema = z.object({ reason: z.string().min(3).max(500) });

// POST /api/admin/vendors/:id/reject
router.post('/vendors/:id/reject', async (req, res) => {
  const parsed = rejectSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 'Reason is required', 400);

  const { error } = await supabaseAdmin.rpc('reject_vendor', {
    p_vendor_id: req.params.id,
    p_reason: parsed.data.reason,
  });
  if (error) return fail(res, error.message, 500);
  return ok(res, { rejected: true });
});

// POST /api/admin/vendors/:id/suspend
router.post('/vendors/:id/suspend', async (req, res) => {
  const { error } = await supabaseAdmin.rpc('suspend_vendor', {
    p_vendor_id: req.params.id,
    p_reason: (req.body?.reason as string) ?? null,
  });
  if (error) return fail(res, error.message, 500);
  return ok(res, { suspended: true });
});

export default router;