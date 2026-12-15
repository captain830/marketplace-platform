import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { ok, fail, parsePagination } from '../utils/http';

const router = Router();

const listQuerySchema = z.object({
  q: z.string().trim().optional(),
  category: z.string().trim().optional(), // category slug
  store: z.string().trim().optional(),    // store slug
  min_price: z.coerce.number().min(0).optional(),
  max_price: z.coerce.number().min(0).optional(),
  rating: z.coerce.number().min(0).max(5).optional(),
  in_stock: z.enum(['true', 'false']).optional(),
  featured: z.enum(['true', 'false']).optional(),
  sort: z
    .enum(['newest', 'price_asc', 'price_desc', 'popular', 'rating'])
    .default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(12),
});

// GET /api/products
router.get('/', async (req, res) => {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) return fail(res, 'Invalid query parameters', 400);

  const q = parsed.data;
  const { from, to, page, limit } = parsePagination(q);

  let query = supabaseAdmin
    .from('products')
    .select(
      `
      id, name, slug, price, compare_at_price, currency, stock, brand,
      rating_avg, rating_count, is_featured, created_at,
      store:stores!inner ( id, name, slug, logo_url, status ),
      category:categories ( id, name, slug ),
      images:product_images ( id, url, alt, is_primary, sort_order )
      `,
      { count: 'exact' }
    )
    .eq('is_active', true)
    .eq('store.status', 'active');

  if (q.q) {
    query = query.textSearch('search_vector', q.q, { type: 'websearch' });
  }

  if (q.category) {
    // Match category or its children
    const { data: cat } = await supabaseAdmin
      .from('categories')
      .select('id')
      .eq('slug', q.category)
      .maybeSingle();

    if (!cat) return ok(res, { items: [], page, limit, total: 0 });

    const { data: children } = await supabaseAdmin
      .from('categories')
      .select('id')
      .eq('parent_id', cat.id);

    const ids = [cat.id, ...(children ?? []).map((c) => c.id)];
    query = query.in('category_id', ids);
  }

  if (q.store) {
    query = query.eq('store.slug', q.store);
  }

  if (q.min_price !== undefined) query = query.gte('price', q.min_price);
  if (q.max_price !== undefined) query = query.lte('price', q.max_price);
  if (q.rating !== undefined) query = query.gte('rating_avg', q.rating);
  if (q.in_stock === 'true') query = query.gt('stock', 0);
  if (q.featured === 'true') query = query.eq('is_featured', true);

  switch (q.sort) {
    case 'price_asc':
      query = query.order('price', { ascending: true });
      break;
    case 'price_desc':
      query = query.order('price', { ascending: false });
      break;
    case 'popular':
      query = query.order('views_count', { ascending: false });
      break;
    case 'rating':
      query = query.order('rating_avg', { ascending: false });
      break;
    case 'newest':
    default:
      query = query.order('created_at', { ascending: false });
  }

  const { data, error, count } = await query.range(from, to);

  if (error) return fail(res, error.message, 500);

  const items = (data ?? []).map((p: any) => ({
    ...p,
    store: Array.isArray(p.store) ? p.store[0] : p.store,
    category: Array.isArray(p.category) ? p.category[0] : p.category,
    primary_image:
      (p.images ?? []).find((i: any) => i.is_primary) ??
      (p.images ?? [])[0] ??
      null,
  }));

  return ok(res, { items, page, limit, total: count ?? 0 });
});

// GET /api/products/:slug
router.get('/:slug', async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('products')
    .select(
      `
      id, name, slug, description, price, compare_at_price, currency, sku,
      brand, stock, rating_avg, rating_count, is_featured, created_at, views_count,
      store:stores!inner ( id, name, slug, description, logo_url, banner_url, status, city, phone ),
      category:categories ( id, name, slug ),
      images:product_images ( id, url, alt, is_primary, sort_order ),
      variants:product_variants ( id, name, value, price_delta, stock, sku )
      `
    )
    .eq('slug', req.params.slug)
    .eq('is_active', true)
    .eq('store.status', 'active')
    .maybeSingle();

  if (error) return fail(res, error.message, 500);
  if (!data) return fail(res, 'Product not found', 404);

  // Best-effort increment view count (fire and forget)
  void supabaseAdmin
    .rpc('increment_product_views', { p_product_id: data.id })
    .then(() => undefined);

  const p: any = data;
  const images = (p.images ?? []).sort((a: any, b: any) => a.sort_order - b.sort_order);

  const product = {
    ...p,
    store: Array.isArray(p.store) ? p.store[0] : p.store,
    category: Array.isArray(p.category) ? p.category[0] : p.category,
    images,
  };

  // Related products (same category, different id)
  let related: any[] = [];
  if (product.category?.id) {
    const { data: rel } = await supabaseAdmin
      .from('products')
      .select(
        `id, name, slug, price, compare_at_price, currency, stock, rating_avg, rating_count, is_featured,
         store:stores!inner ( id, name, slug, status ),
         images:product_images ( url, is_primary, sort_order )`
      )
      .eq('category_id', product.category.id)
      .eq('is_active', true)
      .eq('store.status', 'active')
      .neq('id', product.id)
      .limit(8);

    related = (rel ?? []).map((r: any) => ({
      ...r,
      store: Array.isArray(r.store) ? r.store[0] : r.store,
      primary_image:
        (r.images ?? []).find((i: any) => i.is_primary) ??
        (r.images ?? [])[0] ??
        null,
    }));
  }

  return ok(res, { product, related });
});

export default router;