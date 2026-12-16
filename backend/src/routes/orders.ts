import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth } from '../middleware/auth';
import { ok, fail, parsePagination } from '../utils/http';

const router = Router();
router.use(requireAuth);

// GET /api/orders  — customer's own orders
router.get('/', async (req, res) => {
  const { from, to, page, limit } = parsePagination(req.query as any);

  const { data, error, count } = await supabaseAdmin
    .from('orders')
    .select(
      `
      id, order_number, status, total, currency, created_at,
      vendor_orders (
        id, status, store:stores ( id, name, slug )
      )
      `,
      { count: 'exact' }
    )
    .eq('customer_id', req.user!.id)
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) return fail(res, error.message, 500);
  return ok(res, { items: data ?? [], page, limit, total: count ?? 0 });
});

// GET /api/orders/:id
router.get('/:id', async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('orders')
    .select(
      `
      *,
      payments ( id, status, payment_method, amount, currency, paid_at, failure_reason ),
      vendor_orders (
        id, status, subtotal, delivery_fee, commission_amount, vendor_net,
        tracking_number, tracking_url, accepted_at, shipped_at, delivered_at,
        store:stores ( id, name, slug, logo_url, phone ),
        items:order_items ( id, product_id, product_name, product_image, unit_price, quantity, line_total )
      )
      `
    )
    .eq('id', req.params.id)
    .eq('customer_id', req.user!.id)
    .maybeSingle();

  if (error) return fail(res, error.message, 500);
  if (!data) return fail(res, 'Order not found', 404);
  return ok(res, data);
});

export default router;