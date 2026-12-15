import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth } from '../middleware/auth';
import { ok, fail } from '../utils/http';
import { uniqueSlug } from '../utils/slug';

const router = Router();
router.use(requireAuth);

async function getVendorStore(userId: string) {
  const { data } = await supabaseAdmin
    .from('vendors')
    .select('id, status, stores(id, status)')
    .eq('user_id', userId)
    .maybeSingle();

  if (!data) return null;
  const stores = (data as any).stores;
  const store = Array.isArray(stores) ? stores[0] : stores;
  return { vendor: data, store };
}

const baseFields = {
  name: z.string().min(2).max(200),
  description: z.string().max(5000).optional().or(z.literal('')),
  category_id: z.string().uuid().nullable().optional(),
  price: z.coerce.number().min(0),
  compare_at_price: z.coerce.number().min(0).nullable().optional(),
  stock: z.coerce.number().int().min(0),
  brand: z.string().max(100).optional().or(z.literal('')),
  sku: z.string().max(80).optional().or(z.literal('')),
  is_active: z.boolean().optional(),
  image_url: z.string().url().optional().or(z.literal('')),
};

const productBaseSchema = z.object({
  name: z.string().min(2).max(200),
  description: z.string().max(5000).optional().or(z.literal('')),
  category_id: z.string().uuid().nullable().optional(),
  price: z.coerce.number().min(0),
  compare_at_price: z.coerce.number().min(0).nullable().optional(),
  stock: z.coerce.number().int().min(0),
  brand: z.string().max(100).optional().or(z.literal('')),
  sku: z.string().max(80).optional().or(z.literal('')),
  is_active: z.boolean().optional(),
  image_url: z.string().url().optional().or(z.literal('')),
});

const productSchema = productBaseSchema.refine(
  (d) =>
    d.compare_at_price == null ||
    d.compare_at_price === 0 ||
    d.compare_at_price >= d.price,
  {
    message: 'Compare-at price must be >= selling price',
    path: ['compare_at_price'],
  }
);

function mapProduct(p: any) {
  return {
    ...p,
    category: Array.isArray(p.category) ? p.category[0] : p.category,
    images: p.images ?? [],
    primary_image:
      (p.images ?? []).find((i: any) => i.is_primary) ??
      (p.images ?? [])[0] ??
      null,
  };
}

// GET /api/vendor/products
router.get('/', async (req, res) => {
  const ctx = await getVendorStore(req.user!.id);
  if (!ctx?.store) return fail(res, 'No store found', 404);

  const { data, error } = await supabaseAdmin
    .from('products')
    .select(
      `id, name, slug, description, price, compare_at_price, stock, brand, sku, is_active, is_featured, created_at, rating_avg, rating_count,
       category:categories ( id, name, slug ),
       images:product_images ( id, url, is_primary, sort_order )`
    )
    .eq('store_id', ctx.store.id)
    .order('created_at', { ascending: false });

  if (error) return fail(res, error.message, 500);
  return ok(res, (data ?? []).map(mapProduct));
});

// GET /api/vendor/products/:id
router.get('/:id', async (req, res) => {
  const ctx = await getVendorStore(req.user!.id);
  if (!ctx?.store) return fail(res, 'No store found', 404);

  const { data, error } = await supabaseAdmin
    .from('products')
    .select(
      `id, name, slug, description, price, compare_at_price, stock, brand, sku, is_active, is_featured,
       category:categories ( id, name, slug ),
       images:product_images ( id, url, is_primary, sort_order )`
    )
    .eq('id', req.params.id)
    .eq('store_id', ctx.store.id)
    .maybeSingle();

  if (error) return fail(res, error.message, 500);
  if (!data) return fail(res, 'Product not found', 404);
  return ok(res, mapProduct(data));
});

// POST /api/vendor/products  (create + optional primary image in one shot)
router.post('/', async (req, res) => {
  const ctx = await getVendorStore(req.user!.id);
  if (!ctx?.vendor) return fail(res, 'No vendor', 404);
  if (ctx.vendor.status !== 'approved') {
    return fail(res, 'Vendor must be approved to add products', 403);
  }
  if (!ctx.store) return fail(res, 'Store not found', 404);

  const parsed = productSchema.safeParse(req.body);
  if (!parsed.success) {
    return fail(res, JSON.stringify(parsed.error.flatten().fieldErrors), 400);
  }

  const { image_url, ...fields } = parsed.data;
  const slug = uniqueSlug(fields.name);

  const { data: product, error } = await supabaseAdmin
    .from('products')
    .insert({
      store_id: ctx.store.id,
      name: fields.name,
      slug,
      description: fields.description || null,
      category_id: fields.category_id ?? null,
      price: fields.price,
      compare_at_price: fields.compare_at_price || null,
      stock: fields.stock,
      brand: fields.brand || null,
      sku: fields.sku || null,
      is_active: fields.is_active ?? true,
    })
    .select('id')
    .single();

  if (error || !product) {
    console.error('[vendorProducts POST] error:', error);
    if (error?.code === '23514') {
      return fail(res, 'Compare-at price must be >= selling price', 400);
    }
    return fail(res, error?.message ?? 'Could not create product', 500);
  }

  if (image_url) {
    await supabaseAdmin.from('product_images').insert({
      product_id: product.id,
      url: image_url,
      is_primary: true,
    });
  }

  const { data: full } = await supabaseAdmin
    .from('products')
    .select(
      `id, name, slug, description, price, compare_at_price, stock, brand, sku, is_active, is_featured, created_at, rating_avg, rating_count,
       category:categories ( id, name, slug ),
       images:product_images ( id, url, is_primary, sort_order )`
    )
    .eq('id', product.id)
    .single();

  return ok(res, { product: mapProduct(full) }, 201);
});

// PATCH /api/vendor/products/:id  (update + replace primary image if provided)
router.patch('/:id', async (req, res) => {
  const ctx = await getVendorStore(req.user!.id);
  if (!ctx?.store) return fail(res, 'No store found', 404);

  const { data: existing } = await supabaseAdmin
    .from('products')
    .select('id, store_id')
    .eq('id', req.params.id)
    .eq('store_id', ctx.store.id)
    .maybeSingle();

  if (!existing) return fail(res, 'Product not found', 404);

  const parsed = productBaseSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return fail(res, JSON.stringify(parsed.error.flatten().fieldErrors), 400);
  }

  const { image_url, ...fields } = parsed.data;

  const update: Record<string, unknown> = { ...fields };
  if ('description' in fields) update.description = fields.description || null;
  if ('brand' in fields) update.brand = fields.brand || null;
  if ('sku' in fields) update.sku = fields.sku || null;
  if ('compare_at_price' in fields) {
    update.compare_at_price = fields.compare_at_price || null;
  }
  if ('category_id' in fields) update.category_id = fields.category_id ?? null;

  const { error } = await supabaseAdmin
    .from('products')
    .update(update)
    .eq('id', req.params.id);

  if (error) {
    console.error('[vendorProducts PATCH] error:', error);
    if (error.code === '23514') {
      return fail(res, 'Compare-at price must be >= selling price', 400);
    }
    return fail(res, error.message, 500);
  }

  if (image_url) {
  const { data: existingImgs } = await supabaseAdmin
    .from('product_images')
    .select('id')
    .eq('product_id', req.params.id)
    .eq('is_primary', true)
    .limit(1);

  const first = existingImgs?.[0];

  if (first) {
    await supabaseAdmin
      .from('product_images')
      .update({ url: image_url })
      .eq('id', first.id);
  } else {
    await supabaseAdmin.from('product_images').insert({
      product_id: req.params.id,
      url: image_url,
      is_primary: true,
    });
  }
}

  const { data: full } = await supabaseAdmin
    .from('products')
    .select(
      `id, name, slug, description, price, compare_at_price, stock, brand, sku, is_active, is_featured, created_at, rating_avg, rating_count,
       category:categories ( id, name, slug ),
       images:product_images ( id, url, is_primary, sort_order )`
    )
    .eq('id', req.params.id)
    .single();

  return ok(res, { product: mapProduct(full) });
});

// DELETE /api/vendor/products/:id
router.delete('/:id', async (req, res) => {
  const ctx = await getVendorStore(req.user!.id);
  if (!ctx?.store) return fail(res, 'No store found', 404);

  const { data: existing } = await supabaseAdmin
    .from('products')
    .select('id')
    .eq('id', req.params.id)
    .eq('store_id', ctx.store.id)
    .maybeSingle();

  if (!existing) return fail(res, 'Product not found', 404);

  const { error } = await supabaseAdmin
    .from('products')
    .delete()
    .eq('id', req.params.id);

  if (error) return fail(res, error.message, 500);
  return ok(res, { deleted: true });
});

export default router;