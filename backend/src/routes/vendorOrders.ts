import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth } from '../middleware/auth';
import { ok, fail } from '../utils/http';

const router = Router();
router.use(requireAuth);

async function getVendorByUser(userId: string) {
  const { data } = await supabaseAdmin
    .from('vendors')
    .select('id, status')
    .eq('user_id', userId)
    .maybeSingle();
  return data;
}

// GET /api/vendor/orders — vendor's own order fulfillments
router.get('/', async (req, res) => {
  const vendor = await getVendorByUser(req.user!.id);
  if (!vendor) return fail(res, 'No vendor', 404);

  const { data, error } = await supabaseAdmin
    .from('vendor_orders')
    .select(
      `
      id, status, subtotal, delivery_fee, commission_amount, vendor_net,
      tracking_number, tracking_url, accepted_at, shipped_at, delivered_at, created_at,
      order:orders (
        id, order_number, customer_name, customer_phone, customer_email,
        delivery_address, delivery_city, delivery_notes, total, created_at, status
      ),
      store:stores ( id, name, slug ),
      items:order_items ( id, product_id, product_name, product_image, unit_price, quantity, line_total )
      `
    )
    .eq('vendor_id', vendor.id)
    .order('created_at', { ascending: false });

  if (error) return fail(res, error.message, 500);

  const items = (data ?? []).map((vo: any) => ({
    ...vo,
    order: Array.isArray(vo.order) ? vo.order[0] : vo.order,
    store: Array.isArray(vo.store) ? vo.store[0] : vo.store,
  }));

  return ok(res, items);
});

// PATCH /api/vendor/orders/:id/status — vendor updates fulfillment status
const statusSchema = z.object({
  status: z
    .enum(['accepted', 'processing', 'shipped', 'delivered', 'cancelled'])
    .optional(),
  tracking_number: z.string().max(120).optional().or(z.literal('')),
  tracking_url: z.string().url().optional().or(z.literal('')),
  note: z.string().max(500).optional().or(z.literal('')),
});

router.patch('/:id/status', async (req, res) => {
  const vendor = await getVendorByUser(req.user!.id);
  if (!vendor) return fail(res, 'No vendor', 404);

  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    return fail(res, JSON.stringify(parsed.error.flatten().fieldErrors), 400);
  }

  const { data: vo } = await supabaseAdmin
    .from('vendor_orders')
    .select('id, vendor_id, status, order_id')
    .eq('id', req.params.id)
    .maybeSingle();

  if (!vo || vo.vendor_id !== vendor.id) return fail(res, 'Order not found', 404);

  const update: Record<string, unknown> = {};
  if (parsed.data.status) update.status = parsed.data.status;
  if (parsed.data.tracking_number) update.tracking_number = parsed.data.tracking_number;
  if (parsed.data.tracking_url) update.tracking_url = parsed.data.tracking_url;

  // Timestamps
  const now = new Date().toISOString();
  if (parsed.data.status === 'accepted' && !update.accepted_at) update.accepted_at = now;
  if (parsed.data.status === 'shipped') update.shipped_at = now;
  if (parsed.data.status === 'delivered') update.delivered_at = now;

  if (Object.keys(update).length === 0) {
    return fail(res, 'Nothing to update', 400);
  }

  const { error } = await supabaseAdmin
    .from('vendor_orders')
    .update(update)
    .eq('id', req.params.id);

  if (error) return fail(res, error.message, 500);

  await supabaseAdmin.from('order_status_history').insert({
    order_id: vo.order_id,
    vendor_order_id: vo.id,
    status: parsed.data.status || vo.status,
    note: parsed.data.note || null,
    changed_by: req.user!.id,
  });

  if (parsed.data.status === 'delivered') {
    await supabaseAdmin.rpc('release_vendor_pending_earnings', {
      p_vendor_order_id: vo.id,
    });
  }

  return ok(res, { updated: true });
});

export default router;