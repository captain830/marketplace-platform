import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth, requireRole } from '../middleware/auth';
import { ok, fail } from '../utils/http';

const router = Router();

// =========================================================
// PUBLIC: subscription plans list
// =========================================================
router.get('/plans', async (_req, res) => {
  const { data, error } = await supabaseAdmin
    .from('subscription_plans')
    .select('id, code, name, description, monthly_price, annual_price, product_limit, commission_discount, features, sort_order')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error) return fail(res, error.message, 500);
  return ok(res, data ?? []);
});

// =========================================================
// PUBLIC: active featured listings (for homepage boost)
// =========================================================
router.get('/featured', async (req, res) => {
  const placement = (req.query.placement as string) || 'home';
  const { data, error } = await supabaseAdmin
    .from('featured_listings')
    .select(
      `
      id, placement, starts_at, ends_at,
      product:products (
        id, name, slug, price, compare_at_price, currency, stock, rating_avg, rating_count, is_featured,
        store:stores ( id, name, slug ),
        images:product_images ( url, is_primary, sort_order )
      )
      `
    )
    .eq('status', 'active')
    .eq('placement', placement)
    .gt('ends_at', new Date().toISOString())
    .order('ends_at', { ascending: true })
    .limit(12);

  if (error) return fail(res, error.message, 500);

  const items = (data ?? []).map((fl: any) => {
    const p = Array.isArray(fl.product) ? fl.product[0] : fl.product;
    return {
      id: fl.id,
      placement: fl.placement,
      ends_at: fl.ends_at,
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

  return ok(res, items.filter((x) => x.product));
});

// =========================================================
// VENDOR: current subscription
// =========================================================
router.get('/vendor/subscription', requireAuth, async (req, res) => {
  const { data: vendor } = await supabaseAdmin
    .from('vendors')
    .select('id')
    .eq('user_id', req.user!.id)
    .maybeSingle();

  if (!vendor) return fail(res, 'No vendor', 404);

  const { data: sub } = await supabaseAdmin
    .from('vendor_subscriptions')
    .select('*, plan:subscription_plans (*)')
    .eq('vendor_id', vendor.id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: payments } = await supabaseAdmin
    .from('subscription_payments')
    .select('*')
    .eq('vendor_id', vendor.id)
    .order('created_at', { ascending: false })
    .limit(20);

  return ok(res, {
    subscription: sub,
    payments: payments ?? [],
  });
});

// =========================================================
// VENDOR: subscribe to a plan (creates pending subscription + payment record)
// NOTE: full payment settlement comes with IntaSend; for now we create a record
//       and the admin can mark it successful once payment is confirmed.
// =========================================================
const subscribeSchema = z.object({
  plan_code: z.string(),
  billing_cycle: z.enum(['monthly', 'annual']).default('monthly'),
});

router.post('/vendor/subscribe', requireAuth, async (req, res) => {
  const parsed = subscribeSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, 'Invalid subscription request', 400);

  const { data: vendor } = await supabaseAdmin
    .from('vendors')
    .select('id, status')
    .eq('user_id', req.user!.id)
    .maybeSingle();

  if (!vendor) return fail(res, 'No vendor', 404);
  if (vendor.status !== 'approved') return fail(res, 'Vendor must be approved', 403);

  const { data: plan } = await supabaseAdmin
    .from('subscription_plans')
    .select('*')
    .eq('code', parsed.data.plan_code)
    .eq('is_active', true)
    .maybeSingle();

  if (!plan) return fail(res, 'Plan not found', 404);

  const amount = parsed.data.billing_cycle === 'annual' ? plan.annual_price : plan.monthly_price;

  // Free plan → activate immediately
  if (amount === 0) {
    // Expire existing active subs
    await supabaseAdmin
      .from('vendor_subscriptions')
      .update({ status: 'expired' })
      .eq('vendor_id', vendor.id)
      .eq('status', 'active');

    const { data: sub, error } = await supabaseAdmin
      .from('vendor_subscriptions')
      .insert({
        vendor_id: vendor.id,
        plan_id: plan.id,
        status: 'active',
        billing_cycle: parsed.data.billing_cycle,
        amount: 0,
        current_period_end:
          parsed.data.billing_cycle === 'annual'
            ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
            : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      })
      .select('*')
      .single();

    if (error) return fail(res, error.message, 500);
    return ok(res, { subscription: sub }, 201);
  }

  // Paid plan → create pending subscription + pending payment record
  // (In Phase 5C/payment flow this would trigger an IntaSend STK push.)
  const { data: sub, error: subErr } = await supabaseAdmin
    .from('vendor_subscriptions')
    .insert({
      vendor_id: vendor.id,
      plan_id: plan.id,
      status: 'pending',
      billing_cycle: parsed.data.billing_cycle,
      amount,
      current_period_end: null,
    })
    .select('*')
    .single();

  if (subErr || !sub) return fail(res, subErr?.message ?? 'Could not create subscription', 500);

  await supabaseAdmin.from('subscription_payments').insert({
    subscription_id: sub.id,
    vendor_id: vendor.id,
    plan_id: plan.id,
    amount,
    status: 'pending',
  });

  return ok(res, { subscription: sub }, 201);
});

// =========================================================
// VENDOR: featured listing purchase
// =========================================================
const featuredSchema = z.object({
  product_id: z.string().uuid(),
  placement: z.enum(['home', 'category', 'search']).default('home'),
  days: z.coerce.number().int().min(1).max(90).default(7),
  amount: z.coerce.number().min(0),
});

router.post('/vendor/feature', requireAuth, async (req, res) => {
  const parsed = featuredSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, JSON.stringify(parsed.error.flatten().fieldErrors), 400);

  const { data: vendor } = await supabaseAdmin
    .from('vendors')
    .select('id')
    .eq('user_id', req.user!.id)
    .maybeSingle();

  if (!vendor) return fail(res, 'No vendor', 404);

  const { data: product } = await supabaseAdmin
    .from('products')
    .select('id, store:stores!inner(vendor_id)')
    .eq('id', parsed.data.product_id)
    .maybeSingle();

  const storeVendorId = (product as any)?.store?.vendor_id ?? (Array.isArray((product as any)?.store) ? (product as any).store[0]?.vendor_id : null);
  if (!product || storeVendorId !== vendor.id) {
    return fail(res, 'Product not found in your store', 404);
  }

  const endsAt = new Date(Date.now() + parsed.data.days * 24 * 60 * 60 * 1000);

  const { data, error } = await supabaseAdmin
    .from('featured_listings')
    .insert({
      vendor_id: vendor.id,
      product_id: parsed.data.product_id,
      placement: parsed.data.placement,
      starts_at: new Date().toISOString(),
      ends_at: endsAt.toISOString(),
      amount: parsed.data.amount,
      status: 'pending',
    })
    .select('*')
    .single();

  if (error) return fail(res, error.message, 500);
  return ok(res, { featured_listing: data }, 201);
});

// =========================================================
// VENDOR: list own featured listings
// =========================================================
router.get('/vendor/featured', requireAuth, async (req, res) => {
  const { data: vendor } = await supabaseAdmin
    .from('vendors')
    .select('id')
    .eq('user_id', req.user!.id)
    .maybeSingle();

  if (!vendor) return fail(res, 'No vendor', 404);

  const { data, error } = await supabaseAdmin
    .from('featured_listings')
    .select(
      `*, product:products ( id, name, slug, price, images:product_images ( url, is_primary, sort_order ) )`
    )
    .eq('vendor_id', vendor.id)
    .order('created_at', { ascending: false });

  if (error) return fail(res, error.message, 500);
  return ok(res, data ?? []);
});

// =========================================================
// ADMIN / SUPER_ADMIN: owner revenue dashboard
// =========================================================
router.get(
  '/admin/dashboard',
  requireAuth,
  requireRole('super_admin', 'admin'),
  async (_req, res) => {
    // Revenue = commissions + subscription income + featured listing income + advertising
    const [commissionsQ, subsQ, featuredQ, adsQ] = await Promise.all([
      supabaseAdmin
        .from('vendor_orders')
        .select('commission_amount, created_at')
        .neq('status', 'cancelled'),
      supabaseAdmin
        .from('subscription_payments')
        .select('amount, status, paid_at, created_at')
        .eq('status', 'successful'),
      supabaseAdmin
        .from('featured_listings')
        .select('amount, status, created_at')
        .eq('status', 'active'),
      supabaseAdmin
        .from('advertising_campaigns')
        .select('amount, status, created_at')
        .eq('status', 'active'),
    ]);

    const commissions = commissionsQ.data ?? [];
    const subs = subsQ.data ?? [];
    const featured = featuredQ.data ?? [];
    const ads = adsQ.data ?? [];

    const sum = (rows: any[], key: string) =>
      rows.reduce((s, r) => s + Number(r[key] || 0), 0);

    const commissionTotal = sum(commissions, 'commission_amount');
    const subscriptionTotal = sum(subs, 'amount');
    const featuredTotal = sum(featured, 'amount');
    const adsTotal = sum(ads, 'amount');
    const totalRevenue = commissionTotal + subscriptionTotal + featuredTotal + adsTotal;

    // Last 30 days by day for a chart
    const days: { date: string; commission: number; subs: number; total: number }[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);

      const dayCommission = commissions
        .filter((c) => c.created_at?.slice(0, 10) === key)
        .reduce((s, c) => s + Number(c.commission_amount || 0), 0);

      const daySubs = subs
        .filter((s2) => (s2.paid_at || s2.created_at)?.slice(0, 10) === key)
        .reduce((s, s2) => s + Number(s2.amount || 0), 0);

      days.push({
        date: key,
        commission: dayCommission,
        subs: daySubs,
        total: dayCommission + daySubs,
      });
    }

    // Get total GMV (all orders) for context
    const { data: gmvRows } = await supabaseAdmin
      .from('orders')
      .select('total, status');
    const gmv = (gmvRows ?? []).filter((o) => o.status !== 'cancelled').reduce(
      (s, o) => s + Number(o.total || 0),
      0
    );

    return ok(res, {
      total_revenue: totalRevenue,
      breakdown: {
        commissions: commissionTotal,
        subscriptions: subscriptionTotal,
        featured_listings: featuredTotal,
        advertising: adsTotal,
      },
      gmv,
      daily: days,
    });
  }
);

// =========================================================
// ADMIN: mark subscription payment as successful (manual)
// =========================================================
router.post(
  '/admin/subscription-payments/:id/complete',
  requireAuth,
  requireRole('super_admin', 'admin'),
  async (req, res) => {
    const { data: sp } = await supabaseAdmin
      .from('subscription_payments')
      .select('*, subscription:vendor_subscriptions (*)')
      .eq('id', req.params.id)
      .maybeSingle();

    if (!sp) return fail(res, 'Subscription payment not found', 404);

    const sub = Array.isArray(sp.subscription) ? sp.subscription[0] : sp.subscription;

    await supabaseAdmin
      .from('subscription_payments')
      .update({ status: 'successful', paid_at: new Date().toISOString() })
      .eq('id', sp.id);

    if (sub) {
      // Activate subscription
      const end = new Date();
      if (sub.billing_cycle === 'annual') end.setFullYear(end.getFullYear() + 1);
      else end.setMonth(end.getMonth() + 1);

      // Expire other active subscriptions
      await supabaseAdmin
        .from('vendor_subscriptions')
        .update({ status: 'expired' })
        .eq('vendor_id', sub.vendor_id)
        .eq('status', 'active')
        .neq('id', sub.id);

      await supabaseAdmin
        .from('vendor_subscriptions')
        .update({
          status: 'active',
          current_period_end: end.toISOString(),
        })
        .eq('id', sub.id);
    }

    return ok(res, { completed: true });
  }
);

export default router;