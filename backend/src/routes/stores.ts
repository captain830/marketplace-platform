import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { ok, fail, parsePagination } from '../utils/http';

const router = Router();

// GET /api/stores — list active stores (paginated)
router.get('/', async (req, res) => {
  const { from, to, page, limit } = parsePagination(req.query as any);

  const { data, error, count } = await supabaseAdmin
    .from('stores')
    .select('id, name, slug, description, logo_url, banner_url, city, created_at', {
      count: 'exact',
    })
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) return fail(res, error.message, 500);
  return ok(res, { items: data ?? [], page, limit, total: count ?? 0 });
});

// GET /api/stores/:slug — storefront + its active products
router.get('/:slug', async (req, res) => {
  const { data: store, error } = await supabaseAdmin
    .from('stores')
    .select('id, name, slug, description, logo_url, banner_url, phone, email, city, address, status')
    .eq('slug', req.params.slug)
    .eq('status', 'active')
    .maybeSingle();

  if (error) return fail(res, error.message, 500);
  if (!store) return fail(res, 'Store not found', 404);

  const { data: products } = await supabaseAdmin
    .from('products')
    .select(
      `id, name, slug, price, compare_at_price, currency, stock, rating_avg, rating_count,
       images:product_images ( url, is_primary, sort_order )`
    )
    .eq('store_id', store.id)
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(24);

  const items = (products ?? []).map((p: any) => ({
    ...p,
    primary_image:
      (p.images ?? []).find((i: any) => i.is_primary) ??
      (p.images ?? [])[0] ??
      null,
  }));

  return ok(res, { store, products: items });
});

export default router;