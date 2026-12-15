import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth } from '../middleware/auth';
import { ok, fail } from '../utils/http';

const router = Router();
router.use(requireAuth);

const checkoutSchema = z.object({
  customer_name: z.string().min(2).max(120),
  customer_phone: z.string().min(7).max(20),
  customer_email: z.string().email().optional().or(z.literal('')),
  delivery_address: z.string().min(3).max(500),
  delivery_city: z.string().max(80).optional().or(z.literal('')),
  delivery_notes: z.string().max(500).optional().or(z.literal('')),
});

// POST /api/checkout
// Reads the user's cart, calls create_order_from_cart RPC (atomic), clears cart
router.post('/', async (req, res) => {
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    return fail(res, JSON.stringify(parsed.error.flatten().fieldErrors), 400);
  }

  // 1. Get cart items
  const { data: cart } = await supabaseAdmin
    .from('carts')
    .select('id')
    .eq('user_id', req.user!.id)
    .maybeSingle();

  if (!cart) return fail(res, 'Cart is empty', 400);

  const { data: cartItems, error: ciErr } = await supabaseAdmin
    .from('cart_items')
    .select('product_id, quantity')
    .eq('cart_id', cart.id);

  if (ciErr) return fail(res, ciErr.message, 500);
  if (!cartItems || cartItems.length === 0) return fail(res, 'Cart is empty', 400);

  // 2. Call atomic RPC
  const { data: orderId, error } = await supabaseAdmin.rpc('create_order_from_cart', {
    p_customer_id: req.user!.id,
    p_customer_name: parsed.data.customer_name,
    p_customer_phone: parsed.data.customer_phone,
    p_customer_email: parsed.data.customer_email || req.user!.email,
    p_delivery_address: parsed.data.delivery_address,
    p_delivery_city: parsed.data.delivery_city || null,
    p_delivery_notes: parsed.data.delivery_notes || null,
    p_items: cartItems,
  });

  if (error) {
    console.error('[checkout] RPC error:', error);
    return fail(res, error.message || 'Checkout failed', 400);
  }

  // 3. Clear the cart
  await supabaseAdmin.from('cart_items').delete().eq('cart_id', cart.id);

  // 4. Return the created order with its vendor split
  const { data: order } = await supabaseAdmin
    .from('orders')
    .select(
      `
      *,
      vendor_orders (
        id, status, subtotal, delivery_fee, commission_amount, vendor_net,
        store:stores ( id, name, slug ),
        items:order_items ( id, product_id, product_name, product_image, unit_price, quantity, line_total )
      )
      `
    )
    .eq('id', orderId)
    .single();

  return ok(res, { order }, 201);
});

export default router;