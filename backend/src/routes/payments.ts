import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../config/supabase';
import { requireAuth } from '../middleware/auth';
import { ok, fail } from '../utils/http';
import { env } from '../config/env';
import { getProvider, DEFAULT_PROVIDER } from '../services/payments';

const router = Router();
router.use(requireAuth);

// ⚠️ Must be BEFORE /:orderId/status so "methods" is not treated as an orderId
router.get('/methods', async (_req, res) => {
  return ok(res, {
    methods: [
      { code: 'mpesa', label: 'M-Pesa STK Push', available: true },
      { code: 'card', label: 'Card (Visa/Mastercard)', available: true },
    ],
  });
});

const initiateSchema = z.object({
  order_id: z.string().uuid(),
  method: z.enum(['mpesa', 'card']),
  phone: z.string().min(9).max(15).optional(),
});

router.post('/initiate', async (req, res) => {
  const parsed = initiateSchema.safeParse(req.body);
  if (!parsed.success) {
    return fail(res, JSON.stringify(parsed.error.flatten().fieldErrors), 400);
  }
  const { order_id, method, phone } = parsed.data;

  const { data: order } = await supabaseAdmin
    .from('orders')
    .select('id, order_number, total, currency, status, customer_phone, customer_email')
    .eq('id', order_id)
    .eq('customer_id', req.user!.id)
    .maybeSingle();

  if (!order) return fail(res, 'Order not found', 404);
  if (order.status !== 'pending_payment') {
    return fail(res, `Order is ${order.status}, cannot pay again`, 400);
  }

  const { data: existing } = await supabaseAdmin
    .from('payments')
    .select('id, provider_reference, status')
    .eq('order_id', order.id)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  let paymentId = existing?.id;
  let providerReference = existing?.provider_reference;

  if (!paymentId) {
    const phoneToUse = method === 'mpesa' ? (phone || order.customer_phone) : undefined;
    if (method === 'mpesa' && !phoneToUse) {
      return fail(res, 'Phone number required for M-Pesa', 400);
    }

    const { data: payment, error } = await supabaseAdmin
      .from('payments')
      .insert({
        order_id: order.id,
        user_id: req.user!.id,
        provider: DEFAULT_PROVIDER,
        payment_method: method,
        amount: order.total,
        currency: order.currency,
        phone: phoneToUse ?? null,
        status: 'pending',
      })
      .select('*')
      .single();

    if (error || !payment) return fail(res, error?.message ?? 'Could not create payment', 500);
    paymentId = payment.id;

    try {
      const provider = getProvider(DEFAULT_PROVIDER);
      const callbackUrl = `${env.BACKEND_URL}/api/webhooks/intasend`;
      const result = await provider.initiatePayment({
        amount: order.total,
        currency: order.currency,
        phone: phoneToUse!,
        email: order.customer_email ?? undefined,
        orderNumber: order.order_number,
        userId: req.user!.id,
        paymentId: payment.id,
        callbackUrl,
        narration: `Order ${order.order_number}`,
      });

      providerReference = result.providerReference;

      await supabaseAdmin
        .from('payments')
        .update({
          provider_reference: providerReference,
          provider_payload: result.raw as any,
          status: result.status === 'successful' ? 'successful' : 'processing',
        })
        .eq('id', payment.id);

      await supabaseAdmin.from('payment_attempts').insert({
        payment_id: payment.id,
        event: 'initiated',
        status: result.status,
        metadata: result.raw as any,
      });

      return ok(res, {
        payment_id: payment.id,
        provider_reference: providerReference,
        status: result.status,
        message:
          method === 'mpesa'
            ? 'STK push sent — check your phone and enter your PIN'
            : 'Payment initiated — follow the provider instructions',
      });
    } catch (e: any) {
      console.error('[payments/initiate] provider error:', e?.response?.data ?? e);
      await supabaseAdmin
        .from('payments')
        .update({
          status: 'failed',
          failure_reason: e?.message ?? 'Provider error',
        })
        .eq('id', payment.id);

      await supabaseAdmin.from('payment_attempts').insert({
        payment_id: payment.id,
        event: 'initiate_failed',
        status: 'failed',
        metadata: { message: e?.message, response: e?.response?.data } as any,
      });

      return fail(res, e?.response?.data?.detail || e?.message || 'Provider error', 500);
    }
  }

  if (providerReference) {
    try {
      const provider = getProvider(DEFAULT_PROVIDER);
      const verified = await provider.verifyPayment(providerReference);
      return ok(res, {
        payment_id: paymentId,
        provider_reference: providerReference,
        status: verified.status,
      });
    } catch {
      return ok(res, { payment_id: paymentId, provider_reference: providerReference, status: 'processing' });
    }
  }

  return ok(res, { payment_id: paymentId, status: 'processing' });
});

router.get('/:orderId/status', async (req, res) => {
  const { data: payment } = await supabaseAdmin
    .from('payments')
    .select('*')
    .eq('order_id', req.params.orderId)
    .eq('user_id', req.user!.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!payment) return fail(res, 'No payment for this order', 404);

  if (
    (payment.status === 'pending' || payment.status === 'processing') &&
    payment.provider_reference
  ) {
    try {
      const provider = getProvider(payment.provider);
      const verified = await provider.verifyPayment(payment.provider_reference);

      if (verified.status === 'successful') {
        await supabaseAdmin
          .from('payments')
          .update({
            status: 'successful',
            paid_at: verified.paidAt ?? new Date().toISOString(),
            provider_payload: verified.raw as any,
          })
          .eq('id', payment.id);

        await supabaseAdmin
          .from('orders')
          .update({ status: 'paid' })
          .eq('id', payment.order_id);

        // Email confirmation
        const { data: fullOrder } = await supabaseAdmin
          .from('orders')
          .select('order_number, total, currency, customer_email')
          .eq('id', payment.order_id)
          .single();

        if (fullOrder?.customer_email) {
          const { sendEmail, orderConfirmationHtml } = await import('../services/notifications/email');
          sendEmail({
            to: fullOrder.customer_email,
            subject: `Order ${fullOrder.order_number} confirmed`,
            html: orderConfirmationHtml(fullOrder.order_number, fullOrder.total, fullOrder.currency),
          });
        }

        // Settle vendor earnings
        await supabaseAdmin.rpc('settle_vendor_earnings', {
          p_order_id: payment.order_id,
        });

        payment.status = 'successful';
        payment.paid_at = verified.paidAt ?? new Date().toISOString();
      } else if (verified.status === 'failed' || verified.status === 'cancelled') {
        await supabaseAdmin
          .from('payments')
          .update({
            status: verified.status,
            failure_reason: 'Provider reported failure',
          })
          .eq('id', payment.id);
        payment.status = verified.status;
      }
    } catch {
      // keep existing status
    }
  }

  return ok(res, {
    payment_id: payment.id,
    status: payment.status,
    amount: payment.amount,
    method: payment.payment_method,
    paid_at: payment.paid_at,
    failure_reason: payment.failure_reason,
  });
});

export default router;