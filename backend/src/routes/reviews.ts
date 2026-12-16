import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth } from '../middleware/auth';
import { ok, fail } from '../utils/http';

const router = Router();

// GET /api/reviews/product/:productId
router.get('/product/:productId', async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('reviews')
    .select('id, rating, title, comment, is_verified_purchase, created_at, user:profiles ( full_name )')
    .eq('product_id', req.params.productId)
    .eq('is_approved', true)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) return fail(res, error.message, 500);
  return ok(res, data ?? []);
});

// GET /api/reviews/me — user's own reviews
router.get('/me', requireAuth, async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('reviews')
    .select('*, product:products ( id, name, slug, images:product_images ( url, is_primary ) )')
    .eq('user_id', req.user!.id)
    .order('created_at', { ascending: false });

  if (error) return fail(res, error.message, 500);
  return ok(res, data ?? []);
});

// POST /api/reviews — create review (verified-purchase check)
const createSchema = z.object({
  product_id: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().max(120).optional().or(z.literal('')),
  comment: z.string().max(2000).optional().or(z.literal('')),
});

router.post('/', requireAuth, async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, JSON.stringify(parsed.error.flatten().fieldErrors), 400);

  // Check verified purchase: has this user bought the product in a delivered/paid order?
  const { data: orders } = await supabaseAdmin
    .from('order_items')
    .select('id, vendor_order:vendor_orders!inner ( order_id, status, order:orders ( customer_id, status ) )')
    .eq('product_id', parsed.data.product_id);

  let verified = false;
  for (const oi of orders ?? []) {
    const vo = (oi as any).vendor_order;
    const order = Array.isArray(vo?.order) ? vo.order[0] : vo?.order;
    if (order?.customer_id === req.user!.id && order?.status === 'paid') {
      verified = true;
      break;
    }
  }

  const { data, error } = await supabaseAdmin
    .from('reviews')
    .upsert(
      {
        product_id: parsed.data.product_id,
        user_id: req.user!.id,
        rating: parsed.data.rating,
        title: parsed.data.title || null,
        comment: parsed.data.comment || null,
        is_verified_purchase: verified,
      },
      { onConflict: 'product_id,user_id,vendor_order_id' }
    )
    .select('*')
    .single();

  if (error) return fail(res, error.message, 500);
  return ok(res, { review: data }, 201);
});

// DELETE /api/reviews/:id
router.delete('/:id', requireAuth, async (req, res) => {
  const { data: review } = await supabaseAdmin
    .from('reviews')
    .select('user_id')
    .eq('id', req.params.id)
    .maybeSingle();

  if (!review) return fail(res, 'Review not found', 404);
  if (review.user_id !== req.user!.id) return fail(res, 'Not your review', 403);

  const { error } = await supabaseAdmin.from('reviews').delete().eq('id', req.params.id);
  if (error) return fail(res, error.message, 500);
  return ok(res, { deleted: true });
});

export default router;