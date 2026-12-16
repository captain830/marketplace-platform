import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth, requireRole } from '../middleware/auth';
import { ok, fail } from '../utils/http';

const router = Router();

// VENDOR: analytics
router.get('/vendor', requireAuth, async (req, res) => {
  const { data: vendor } = await supabaseAdmin
    .from('vendors')
    .select('id')
    .eq('user_id', req.user!.id)
    .maybeSingle();

  if (!vendor) return fail(res, 'No vendor', 404);

  // Orders in last 30 days
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const { data: orders } = await supabaseAdmin
    .from('vendor_orders')
    .select('id, subtotal, vendor_net, status, created_at')
    .eq('vendor_id', vendor.id)
    .gte('created_at', since)
    .order('created_at', { ascending: true });

  const rows = orders ?? [];

  // Build 30-day series
  const days: Record<string, { date: string; revenue: number; orders: number }> = {};
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    days[key] = { date: key, revenue: 0, orders: 0 };
  }
  for (const o of rows) {
    const key = o.created_at.slice(0, 10);
    if (days[key]) {
      days[key].revenue += Number(o.subtotal || 0);
      days[key].orders += 1;
    }
  }

  // Top products
  const { data: items } = await supabaseAdmin
    .from('order_items')
    .select('product_name, quantity, line_total, vendor_order:vendor_orders!inner(vendor_id, created_at)')
    .eq('vendor_order.vendor_id', vendor.id)
    .gte('vendor_order.created_at', since);

  const topMap: Record<string, { name: string; qty: number; revenue: number }> = {};
  for (const it of items ?? []) {
    const name = it.product_name;
    if (!topMap[name]) topMap[name] = { name, qty: 0, revenue: 0 };
    topMap[name].qty += it.quantity;
    topMap[name].revenue += Number(it.line_total || 0);
  }
  const topProducts = Object.values(topMap)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10);

  const totalRevenue = rows.reduce((s, o) => s + Number(o.subtotal || 0), 0);
  const totalOrders = rows.length;
  const completedOrders = rows.filter((o) => o.status === 'delivered').length;

  return ok(res, {
    total_revenue: totalRevenue,
    total_orders: totalOrders,
    completed_orders: completedOrders,
    daily: Object.values(days),
    top_products: topProducts,
  });
});

// ADMIN: analytics
router.get('/admin', requireAuth, requireRole('super_admin', 'admin'), async (_req, res) => {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const [{ data: orders }, { data: vendors }, { data: products }, { data: customers }] = await Promise.all([
    supabaseAdmin.from('orders').select('total, status, created_at').gte('created_at', since),
    supabaseAdmin.from('vendors').select('status'),
    supabaseAdmin.from('products').select('is_active'),
    supabaseAdmin.from('profiles').select('role'),
  ]);

  const ordersRows = orders ?? [];
  const daily: Record<string, { date: string; revenue: number; orders: number }> = {};
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    daily[key] = { date: key, revenue: 0, orders: 0 };
  }
  for (const o of ordersRows) {
    const key = o.created_at.slice(0, 10);
    if (daily[key]) {
      daily[key].revenue += Number(o.total || 0);
      daily[key].orders += 1;
    }
  }

  const totalGmv = ordersRows.reduce((s, o) => s + Number(o.total || 0), 0);

  return ok(res, {
    total_gmv_30d: totalGmv,
    total_orders_30d: ordersRows.length,
    vendors: {
      total: (vendors ?? []).length,
      approved: (vendors ?? []).filter((v) => v.status === 'approved').length,
      pending: (vendors ?? []).filter((v) => v.status === 'pending').length,
    },
    products: {
      total: (products ?? []).length,
      active: (products ?? []).filter((p) => p.is_active).length,
    },
    customers: (customers ?? []).filter((c) => c.role === 'customer').length,
    daily: Object.values(daily),
  });
});

export default router;