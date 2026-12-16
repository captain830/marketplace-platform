import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth, requireRole } from '../middleware/auth';
import { ok, fail, parsePagination } from '../utils/http';

const router = Router();

async function getVendorAndAccount(userId: string) {
  const { data: vendor } = await supabaseAdmin
    .from('vendors')
    .select('id, business_name, vendor_settings(payout_phone)')
    .eq('user_id', userId)
    .maybeSingle();

  if (!vendor) return null;

  const { data: account } = await supabaseAdmin
    .from('financial_accounts')
    .select('*')
    .eq('vendor_id', vendor.id)
    .maybeSingle();

  return { vendor, account };
}

// VENDOR: wallet summary
router.get('/me', requireAuth, async (req, res) => {
  const ctx = await getVendorAndAccount(req.user!.id);
  if (!ctx) return fail(res, 'No vendor', 404);
  if (!ctx.account) return fail(res, 'Financial account not found', 404);

  const { data: ledger } = await supabaseAdmin
    .from('financial_ledger')
    .select('*')
    .eq('vendor_id', ctx.vendor.id)
    .order('created_at', { ascending: false })
    .limit(50);

  const { data: payouts } = await supabaseAdmin
    .from('payout_requests')
    .select('*')
    .eq('vendor_id', ctx.vendor.id)
    .order('created_at', { ascending: false })
    .limit(20);

  return ok(res, {
    vendor_id: ctx.vendor.id,
    account: ctx.account,
    ledger: ledger ?? [],
    payouts: payouts ?? [],
  });
});

// VENDOR: request withdrawal
const withdrawalSchema = z.object({
  amount: z.coerce.number().positive(),
  payout_phone: z.string().min(9).max(15),
  notes: z.string().max(500).optional().or(z.literal('')),
});

router.post('/me/withdraw', requireAuth, async (req, res) => {
  const parsed = withdrawalSchema.safeParse(req.body);
  if (!parsed.success) return fail(res, JSON.stringify(parsed.error.flatten().fieldErrors), 400);

  const ctx = await getVendorAndAccount(req.user!.id);
  if (!ctx || !ctx.account) return fail(res, 'No vendor account', 404);

  const { data: settings } = await supabaseAdmin
    .from('platform_settings')
    .select('min_withdrawal_amount, withdrawal_fee, currency')
    .eq('id', 'default')
    .single();

  const minAmount = Number(settings?.min_withdrawal_amount ?? 500);
  const fee = Number(settings?.withdrawal_fee ?? 0);

  if (parsed.data.amount < minAmount) {
    return fail(res, `Minimum withdrawal is ${minAmount}`, 400);
  }
  if (parsed.data.amount > Number(ctx.account.available_balance)) {
    return fail(res, 'Insufficient available balance', 400);
  }

  const netAmount = parsed.data.amount - fee;
  if (netAmount <= 0) return fail(res, 'Amount too small after fee', 400);

  // Reserve funds
  const { error: updErr } = await supabaseAdmin
    .from('financial_accounts')
    .update({ available_balance: Number(ctx.account.available_balance) - parsed.data.amount })
    .eq('id', ctx.account.id);

  if (updErr) return fail(res, updErr.message, 500);

  const { data: payout, error } = await supabaseAdmin
    .from('payout_requests')
    .insert({
      vendor_id: ctx.vendor.id,
      amount: parsed.data.amount,
      fee,
      net_amount: netAmount,
      currency: settings?.currency ?? 'KES',
      payout_phone: parsed.data.payout_phone,
      status: 'pending',
      admin_notes: parsed.data.notes || null,
    })
    .select('*')
    .single();

  if (error || !payout) {
    await supabaseAdmin
      .from('financial_accounts')
      .update({ available_balance: Number(ctx.account.available_balance) })
      .eq('id', ctx.account.id);
    return fail(res, error?.message ?? 'Could not create payout request', 500);
  }

  return ok(res, { payout_request: payout }, 201);
});

// ADMIN: list payout requests
router.get(
  '/admin/payouts',
  requireAuth,
  requireRole('super_admin', 'admin'),
  async (req, res) => {
    const status = (req.query.status as string) || 'pending';
    const { from, to, page, limit } = parsePagination(req.query as any);

    let q = supabaseAdmin
      .from('payout_requests')
      .select(`*, vendor:vendors ( id, business_name, business_email, business_phone )`, {
        count: 'exact',
      })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (status !== 'all') q = q.eq('status', status);

    const { data, error, count } = await q;
    if (error) return fail(res, error.message, 500);
    return ok(res, { items: data ?? [], page, limit, total: count ?? 0 });
  }
);

// ADMIN: approve payout
router.post(
  '/admin/payouts/:id/approve',
  requireAuth,
  requireRole('super_admin', 'admin'),
  async (req, res) => {
    const { data: payout } = await supabaseAdmin
      .from('payout_requests')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (!payout) return fail(res, 'Payout not found', 404);
    if (payout.status !== 'pending') return fail(res, `Payout is already ${payout.status}`, 400);

    const { error } = await supabaseAdmin
      .from('payout_requests')
      .update({
        status: 'processing',
        reviewed_by: req.user!.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', payout.id);

    if (error) return fail(res, error.message, 500);
    return ok(res, { approved: true });
  }
);

// ADMIN: reject payout
router.post(
  '/admin/payouts/:id/reject',
  requireAuth,
  requireRole('super_admin', 'admin'),
  async (req, res) => {
    const reason = (req.body?.reason as string) || 'Rejected by admin';

    const { data: payout } = await supabaseAdmin
      .from('payout_requests')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (!payout) return fail(res, 'Payout not found', 404);
    if (payout.status !== 'pending' && payout.status !== 'processing') {
      return fail(res, `Cannot reject payout in ${payout.status} state`, 400);
    }

    const { data: account } = await supabaseAdmin
      .from('financial_accounts')
      .select('*')
      .eq('vendor_id', payout.vendor_id)
      .maybeSingle();

    if (account) {
      await supabaseAdmin
        .from('financial_accounts')
        .update({
          available_balance: Number(account.available_balance) + Number(payout.amount),
        })
        .eq('id', account.id);
    }

    await supabaseAdmin
      .from('payout_requests')
      .update({
        status: 'rejected',
        admin_notes: reason,
        reviewed_by: req.user!.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', payout.id);

    return ok(res, { rejected: true });
  }
);

// ADMIN: mark payout completed (post ledger entry)
router.post(
  '/admin/payouts/:id/complete',
  requireAuth,
  requireRole('super_admin', 'admin'),
  async (req, res) => {
    const providerReference = (req.body?.provider_reference as string) || null;

    const { data: payout } = await supabaseAdmin
      .from('payout_requests')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (!payout) return fail(res, 'Payout not found', 404);
    if (payout.status !== 'processing') {
      return fail(res, `Payout must be in "processing" state (currently ${payout.status})`, 400);
    }

    const { data: account } = await supabaseAdmin
      .from('financial_accounts')
      .select('*')
      .eq('vendor_id', payout.vendor_id)
      .single();

    if (!account) return fail(res, 'Vendor account not found', 404);

    const transactionId = `payout:${payout.id}`;
    const { error: ledgerErr } = await supabaseAdmin.rpc('post_ledger_entry', {
      p_transaction_id: transactionId,
      p_account_id: account.id,
      p_transaction_type: 'payout',
      p_amount: -Number(payout.amount),
      p_vendor_id: payout.vendor_id,
      p_reference: providerReference,
      p_description: `Payout to ${payout.payout_phone}`,
    });

    if (ledgerErr) return fail(res, ledgerErr.message, 500);

    await supabaseAdmin
      .from('payout_requests')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
        provider_reference: providerReference,
      })
      .eq('id', payout.id);

    return ok(res, { completed: true });
  }
);

// ADMIN: ledger browser
router.get(
  '/admin/ledger',
  requireAuth,
  requireRole('super_admin', 'admin'),
  async (req, res) => {
    const { from, to, page, limit } = parsePagination(req.query as any);
    const { data, error, count } = await supabaseAdmin
      .from('financial_ledger')
      .select(
        `*, account:financial_accounts ( id, account_type, vendor_id ), vendor:vendors ( id, business_name )`,
        { count: 'exact' }
      )
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) return fail(res, error.message, 500);
    return ok(res, { items: data ?? [], page, limit, total: count ?? 0 });
  }
);

export default router;