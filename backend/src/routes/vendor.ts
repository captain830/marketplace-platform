import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth, requireRole } from '../middleware/auth';
import { ok, fail } from '../utils/http';
import { uniqueSlug } from '../utils/slug';
import { STORAGE_BUCKETS, ensureBucketExists } from '../config/storage';

const router = Router();
router.use(requireAuth);

// Helper: get this user's vendor record
async function getVendorByUser(userId: string) {
  const { data } = await supabaseAdmin
    .from('vendors')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  return data;
}

// GET /api/vendor/me — current vendor + store + settings
router.get('/me', async (req, res) => {
  const { data: vendor, error } = await supabaseAdmin
    .from('vendors')
    .select(
      `*,
       store:stores ( * ),
       settings:vendor_settings ( * ),
       documents:vendor_documents ( * )`
    )
    .eq('user_id', req.user!.id)
    .maybeSingle();

  if (error) return fail(res, error.message, 500);
  if (!vendor) return fail(res, 'No vendor application found', 404);

  const v: any = vendor;
  let store = Array.isArray(v.store) ? v.store[0] : v.store;
  let settings = Array.isArray(v.settings) ? v.settings[0] : v.settings;

  // Heal: create store if missing
  if (!store) {
    const { data: newStore } = await supabaseAdmin
      .from('stores')
      .insert({
        vendor_id: v.id,
        name: v.business_name || `Store ${v.id.slice(0, 6)}`,
        slug: `store-${v.id.slice(0, 8)}`,
        status: v.status === 'approved' ? 'active' : 'inactive',
      })
      .select('*')
      .single();
    store = newStore;
  }

  // Heal: create settings if missing
  if (!settings) {
    const { data: newSettings } = await supabaseAdmin
      .from('vendor_settings')
      .insert({ vendor_id: v.id })
      .select('*')
      .single();
    settings = newSettings;
  }

  return ok(res, {
    vendor: {
      ...v,
      store,
      settings,
      documents: v.documents ?? [],
    },
  });
});

const registerSchema = z.object({
  business_name: z.string().min(2).max(120),
  business_email: z.string().email().optional().or(z.literal('')),
  business_phone: z.string().min(7).max(20),
  description: z.string().max(2000).optional().or(z.literal('')),
  store_name: z.string().min(2).max(120),
  store_description: z.string().max(2000).optional().or(z.literal('')),
  store_city: z.string().max(80).optional().or(z.literal('')),
});

// POST /api/vendor/apply — create vendor application + initial store
router.post('/apply', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return fail(res, parsed.error.flatten().fieldErrors as any, 400);
  }

  // Prevent duplicate application
  const existing = await getVendorByUser(req.user!.id);
  if (existing) {
    return fail(res, 'You already have a vendor account or application', 409);
  }

  const { data: vendor, error: vendorError } = await supabaseAdmin
    .from('vendors')
    .insert({
      user_id: req.user!.id,
      business_name: parsed.data.business_name,
      business_email: parsed.data.business_email || null,
      business_phone: parsed.data.business_phone,
      description: parsed.data.description || null,
      status: 'pending',
    })
    .select('id')
    .single();

  if (vendorError || !vendor) {
    return fail(res, vendorError?.message ?? 'Could not create vendor', 500);
  }

  // Store created in draft/inactive state until approval
  const slug = uniqueSlug(parsed.data.store_name);
  await supabaseAdmin.from('stores').insert({
    vendor_id: vendor.id,
    name: parsed.data.store_name,
    slug,
    description: parsed.data.store_description || null,
    city: parsed.data.store_city || null,
    status: 'inactive',
  });

  return ok(res, { vendor_id: vendor.id, status: 'pending' }, 201);
});

// PATCH /api/vendor/store — update store details
const storeSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  description: z.string().max(2000).optional().or(z.literal('')),
  logo_url: z.string().url().optional().or(z.literal('')),
  banner_url: z.string().url().optional().or(z.literal('')),
  phone: z.string().max(20).optional().or(z.literal('')),
  email: z.string().email().optional().or(z.literal('')),
  address: z.string().max(200).optional().or(z.literal('')),
  city: z.string().max(80).optional().or(z.literal('')),
});

router.patch('/store', async (req, res) => {
  const vendor = await getVendorByUser(req.user!.id);
  if (!vendor) return fail(res, 'No vendor found', 404);

  const parsed = storeSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, parsed.error.flatten().fieldErrors as any, 400);

  const { data, error } = await supabaseAdmin
    .from('stores')
    .update(parsed.data)
    .eq('vendor_id', vendor.id)
    .select('*')
    .single();

  if (error) return fail(res, error.message, 500);
  return ok(res, { store: data });
});

// PATCH /api/vendor/settings — update payout/delivery settings
const settingsSchema = z.object({
  payout_phone: z.string().max(20).optional().or(z.literal('')),
  default_delivery_fee: z.coerce.number().min(0).optional(),
  free_delivery_threshold: z.coerce.number().min(0).optional().nullable(),
  return_policy: z.string().max(2000).optional().or(z.literal('')),
  shipping_policy: z.string().max(2000).optional().or(z.literal('')),
});

router.patch('/settings', async (req, res) => {
  const vendor = await getVendorByUser(req.user!.id);
  if (!vendor) return fail(res, 'No vendor found', 404);

  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, parsed.error.flatten().fieldErrors as any, 400);

  const { data, error } = await supabaseAdmin
    .from('vendor_settings')
    .upsert({ vendor_id: vendor.id, ...parsed.data })
    .select('*')
    .single();

  if (error) return fail(res, error.message, 500);
  return ok(res, { settings: data });
});

// GET /api/vendor/documents
router.get('/documents', async (req, res) => {
  const { data: vendor } = await supabaseAdmin
    .from('vendors')
    .select('id')
    .eq('user_id', req.user!.id)
    .maybeSingle();

  if (!vendor) return fail(res, 'No vendor', 404);

  const { data, error } = await supabaseAdmin
    .from('vendor_documents')
    .select('*')
    .eq('vendor_id', vendor.id)
    .order('uploaded_at', { ascending: false });

  if (error) return fail(res, error.message, 500);
  return ok(res, data ?? []);
});

const docSchema = z.object({
  doc_type: z.enum(['national_id', 'business_registration', 'kra_pin', 'other']),
  file_url: z.string().url(),
  file_name: z.string().max(200).optional(),
});

router.post('/documents', async (req, res) => {
  const parsed = docSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, JSON.stringify(parsed.error.flatten().fieldErrors), 400);

  const { data: vendor } = await supabaseAdmin
    .from('vendors')
    .select('id')
    .eq('user_id', req.user!.id)
    .maybeSingle();

  if (!vendor) return fail(res, 'No vendor', 404);

  const { data, error } = await supabaseAdmin
    .from('vendor_documents')
    .insert({
      vendor_id: vendor.id,
      doc_type: parsed.data.doc_type,
      file_url: parsed.data.file_url,
      file_name: parsed.data.file_name ?? null,
      status: 'pending',
    })
    .select('*')
    .single();

  if (error) return fail(res, error.message, 500);
  return ok(res, { document: data }, 201);
});

// ADMIN: review document
router.post(
  '/admin/documents/:id/review',
  requireRole('super_admin', 'admin'),
  async (req, res) => {
    const { status, review_notes } = req.body ?? {};
    if (!['approved', 'rejected'].includes(status)) {
      return fail(res, 'Invalid status', 400);
    }

    const { error } = await supabaseAdmin
      .from('vendor_documents')
      .update({
        status,
        review_notes: review_notes ?? null,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', req.params.id);

    if (error) return fail(res, error.message, 500);
    return ok(res, { reviewed: true });
  }
);

export default router;