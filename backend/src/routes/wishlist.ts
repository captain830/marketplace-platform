import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth } from '../middleware/auth';
import { ok, fail } from '../utils/http';

const router = Router();
router.use(requireAuth);

async function ensureWishlist(userId: string): Promise<string> {
  const { data } = await supabaseAdmin
    .from('wishlists')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  if (data) return data.id;

  const { data: created, error } = await supabaseAdmin
    .from('wishlists')
    .insert({ user_id: userId })
    .select('id')
    .single();

  if (error || !created) throw new Error('Failed to create wishlist');
  return created.id;
}

// GET /api/wishlist
router.get('/', async (req, res) => {
  const userId = req.user!.id;
  const wishlistId = await ensureWishlist(userId);

  const { data, error } = await supabaseAdmin
    .from('wishlist_items')
    .select(
      `
      id, created_at, product_id,
      product:products (
        id, name, slug, price, compare_at_price, currency, stock, rating_avg, rating_count,
        store:stores ( id, name, slug ),
        images:product_images ( url, is_primary, sort_order )
      )
      `
    )
    .eq('wishlist_id', wishlistId)
    .order('created_at', { ascending: false });

  if (error) return fail(res, error.message, 500);

  const items = (data ?? []).map((it: any) => {
    const p = Array.isArray(it.product) ? it.product[0] : it.product;
    return {
      id: it.id,
      product_id: it.product_id,
      created_at: it.created_at,
      product: p
        ? {
            ...p,
            store: Array.isArray(p.store) ? p.store[0] : p.store,
            primary_image:
              (p.images ?? []).find((i: any) => i.is_primary) ??
              (p.images ?? [])[0] ??
              null,
          }
        : null,
    };
  });

  return ok(res, items);
});

const addSchema = z.object({ product_id: z.string().uuid() });

// POST /api/wishlist
router.post('/', async (req, res) => {
  const parsed = addSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 'Invalid product_id', 400);

  const wishlistId = await ensureWishlist(req.user!.id);

  const { error } = await supabaseAdmin
    .from('wishlist_items')
    .insert({ wishlist_id: wishlistId, product_id: parsed.data.product_id });

  if (error && error.code !== '23505') {
    // 23505 = unique violation (already in wishlist) — ignore
    return fail(res, error.message, 500);
  }

  return ok(res, { added: true }, 201);
});

// DELETE /api/wishlist/:productId
router.delete('/:productId', async (req, res) => {
  const wishlistId = await ensureWishlist(req.user!.id);

  const { error } = await supabaseAdmin
    .from('wishlist_items')
    .delete()
    .eq('wishlist_id', wishlistId)
    .eq('product_id', req.params.productId);

  if (error) return fail(res, error.message, 500);
  return ok(res, { removed: true });
});

export default router;