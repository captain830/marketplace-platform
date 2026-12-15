import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth } from '../middleware/auth';
import { ok, fail } from '../utils/http';

const router = Router();
router.use(requireAuth);

async function ensureCart(userId: string): Promise<string> {
  const { data } = await supabaseAdmin
    .from('carts')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  if (data) return data.id;

  const { data: created, error } = await supabaseAdmin
    .from('carts')
    .insert({ user_id: userId })
    .select('id')
    .single();

  if (error || !created) throw new Error('Failed to create cart');
  return created.id;
}

// GET /api/cart
router.get('/', async (req, res) => {
  const cartId = await ensureCart(req.user!.id);

  const { data, error } = await supabaseAdmin
    .from('cart_items')
    .select(
      `
      id, product_id, quantity,
      product:products (
        id, name, slug, price, compare_at_price, currency, stock, is_active,
        store:stores!inner ( id, name, slug, status, vendor_id ),
        images:product_images ( url, is_primary, sort_order )
      )
      `
    )
    .eq('cart_id', cartId)
    .order('created_at', { ascending: false });

  if (error) return fail(res, error.message, 500);

  const items = (data ?? []).map((it: any) => {
    const p = Array.isArray(it.product) ? it.product[0] : it.product;
    const store = p ? (Array.isArray(p.store) ? p.store[0] : p.store) : null;
    return {
      id: it.id,
      product_id: it.product_id,
      quantity: it.quantity,
      product: p
        ? {
            ...p,
            store,
            primary_image:
              (p.images ?? []).find((i: any) => i.is_primary) ??
              (p.images ?? [])[0] ??
              null,
          }
        : null,
    };
  });

  // Group by vendor for multi-vendor summary
  const groups: Record<string, { store_id: string; store_name: string; items: any[]; subtotal: number }> = {};
  for (const it of items) {
    const store = it.product?.store;
    if (!store) continue;
    const key = store.id;
    if (!groups[key]) {
      groups[key] = { store_id: store.id, store_name: store.name, items: [], subtotal: 0 };
    }
    groups[key].items.push(it);
    groups[key].subtotal += (it.product.price * it.quantity);
  }

  const subtotal = items.reduce(
    (s, it) => s + (it.product ? it.product.price * it.quantity : 0),
    0
  );

  return ok(res, {
    items,
    groups: Object.values(groups),
    subtotal,
    currency: 'KES',
  });
});

const addSchema = z.object({
  product_id: z.string().uuid(),
  quantity: z.coerce.number().int().min(1).default(1),
});

// POST /api/cart  — add or increment
router.post('/', async (req, res) => {
  const parsed = addSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 'Invalid product or quantity', 400);

  const { product_id, quantity } = parsed.data;

  const { data: product } = await supabaseAdmin
    .from('products')
    .select('id, stock, is_active')
    .eq('id', product_id)
    .maybeSingle();

  if (!product || !product.is_active) {
    return fail(res, 'Product not available', 404);
  }

  const cartId = await ensureCart(req.user!.id);

  // Check existing quantity
  const { data: existing } = await supabaseAdmin
    .from('cart_items')
    .select('id, quantity')
    .eq('cart_id', cartId)
    .eq('product_id', product_id)
    .maybeSingle();

  const newQty = (existing?.quantity ?? 0) + quantity;

  if (newQty > product.stock) {
    return fail(res, `Only ${product.stock} in stock`, 400);
  }

  if (existing) {
    const { error } = await supabaseAdmin
      .from('cart_items')
      .update({ quantity: newQty })
      .eq('id', existing.id);
    if (error) return fail(res, error.message, 500);
  } else {
    const { error } = await supabaseAdmin
      .from('cart_items')
      .insert({ cart_id: cartId, product_id, quantity });
    if (error) return fail(res, error.message, 500);
  }

  return ok(res, { added: true, quantity: newQty });
});

const updateSchema = z.object({
  quantity: z.coerce.number().int().min(1),
});

// PATCH /api/cart/:itemId
router.patch('/:itemId', async (req, res) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 'Invalid quantity', 400);

  const cartId = await ensureCart(req.user!.id);

  const { data: item } = await supabaseAdmin
    .from('cart_items')
    .select('id, product_id')
    .eq('id', req.params.itemId)
    .eq('cart_id', cartId)
    .maybeSingle();

  if (!item) return fail(res, 'Cart item not found', 404);

  const { data: product } = await supabaseAdmin
    .from('products')
    .select('stock')
    .eq('id', item.product_id)
    .single();

  if (product && parsed.data.quantity > product.stock) {
    return fail(res, `Only ${product.stock} in stock`, 400);
  }

  const { error } = await supabaseAdmin
    .from('cart_items')
    .update({ quantity: parsed.data.quantity })
    .eq('id', req.params.itemId);

  if (error) return fail(res, error.message, 500);
  return ok(res, { updated: true });
});

// DELETE /api/cart/:itemId
router.delete('/:itemId', async (req, res) => {
  const cartId = await ensureCart(req.user!.id);

  const { error } = await supabaseAdmin
    .from('cart_items')
    .delete()
    .eq('id', req.params.itemId)
    .eq('cart_id', cartId);

  if (error) return fail(res, error.message, 500);
  return ok(res, { removed: true });
});

// DELETE /api/cart  — clear entire cart
router.delete('/', async (req, res) => {
  const cartId = await ensureCart(req.user!.id);
  const { error } = await supabaseAdmin.from('cart_items').delete().eq('cart_id', cartId);
  if (error) return fail(res, error.message, 500);
  return ok(res, { cleared: true });
});

export default router;