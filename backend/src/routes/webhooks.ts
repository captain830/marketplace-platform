import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { env } from '../config/env';
import crypto from 'crypto';

const router = Router();

/**
 * IntaSend sends webhooks with a "challenge" header and a JSON body.
 * We verify with HMAC-SHA256(rawBody, INTASEND_WEBHOOK_SECRET).
 *
 * Also: challenge step — for IntaSend, the first webhook is a "challenge"
 * that you must echo back. We support both.
 */
router.post('/intasend', async (req, res) => {
  const rawBody = JSON.stringify(req.body); // exact body must be stringified identically
  const challenge = req.headers['x-intasend-challenge'] as string | undefined;

  // 1) Challenge echo — IntaSend verifies endpoint availability
  if (challenge) {
    return res.status(200).send(challenge);
  }

  // 2) Verify signature
  const signature = (req.headers['x-intasend-signature'] ||
    req.headers['intasend-signature'] ||
    '') as string;

  // If no secret configured, accept in dev only
  let verified = false;
  if (!env.INTASEND_WEBHOOK_SECRET) {
    verified = env.NODE_ENV !== 'production';
  } else if (signature) {
    try {
      const expected = crypto
        .createHmac('sha256', env.INTASEND_WEBHOOK_SECRET)
        .update(rawBody)
        .digest('hex');
      verified = crypto.timingSafeEqual(
        Buffer.from(expected, 'hex'),
        Buffer.from(signature, 'hex')
      );
    } catch {
      verified = false;
    }
  }

  if (!verified) {
    console.warn('[webhook/intasend] signature verification failed');
    return res.status(401).json({ error: 'Invalid signature' });
  }

  // 3) Extract provider_reference + status
  // IntaSend shape: { invoice_id | tracking_id, state, api_ref, amount, currency, ... }
  const body = req.body ?? {};
  const providerReference =
    body.invoice_id ?? body.tracking_id ?? body.provider_reference ?? '';
  const state = (body.state ?? body.status ?? '').toString().toUpperCase();
  const apiRef = body.api_ref ?? null; // our paymentId (or merchant reference)

  const eventId =
    body.event_id ??
    body.webhook_id ??
    `${providerReference}:${state}:${body.timestamp ?? Date.now()}`;

  // 4) Idempotency — record or bail
  const { data: existingEvent } = await supabaseAdmin
    .from('payment_webhook_events')
    .select('id, processed')
    .eq('provider', 'intasend')
    .eq('event_id', eventId)
    .maybeSingle();

  if (existingEvent?.processed) {
    return res.json({ ok: true, duplicate: true });
  }

  let eventRowId = existingEvent?.id;
  if (!eventRowId) {
    const { data: inserted } = await supabaseAdmin
      .from('payment_webhook_events')
      .insert({
        provider: 'intasend',
        event_id: eventId,
        event_type: state || 'unknown',
        payload: body,
        processed: false,
      })
      .select('id')
      .single();
    eventRowId = inserted?.id;
  }

  // 5) Find the payment by provider_reference (or by api_ref = paymentId)
  let payment: any = null;
  if (providerReference) {
    const { data } = await supabaseAdmin
      .from('payments')
      .select('*')
      .eq('provider_reference', providerReference)
      .maybeSingle();
    payment = data;
  }
  if (!payment && apiRef) {
    const { data } = await supabaseAdmin
      .from('payments')
      .select('*')
      .eq('id', apiRef)
      .maybeSingle();
    payment = data;
  }

  if (!payment) {
    await supabaseAdmin
      .from('payment_webhook_events')
      .update({ processed: true, processed_at: new Date().toISOString(), error: 'payment not found' })
      .eq('id', eventRowId);
    return res.json({ ok: true, note: 'payment not found' });
  }

  // 6) Map state → payment status
  let nextStatus: 'pending' | 'processing' | 'successful' | 'failed' | 'cancelled' = 'processing';
  if (state === 'COMPLETE' || state === 'SUCCESSFUL' || state === 'SUCCESS') nextStatus = 'successful';
  else if (state === 'FAILED') nextStatus = 'failed';
  else if (state === 'CANCELED' || state === 'CANCELLED') nextStatus = 'cancelled';
  else if (state === 'PROCESSING') nextStatus = 'processing';
  else if (state === 'PENDING') nextStatus = 'pending';

  // 7) Only move forward — don't overwrite successful with pending
  const terminalStates = ['successful', 'failed', 'cancelled'];
  if (terminalStates.includes(payment.status)) {
    await supabaseAdmin
      .from('payment_webhook_events')
      .update({ processed: true, processed_at: new Date().toISOString(), error: 'already terminal' })
      .eq('id', eventRowId);
    return res.json({ ok: true, note: 'already terminal' });
  }

  // 8) Update payment + order
  const updates: Record<string, unknown> = {
    status: nextStatus,
    provider_payload: body,
  };
  if (nextStatus === 'successful') {
    updates.paid_at = body.completed_at ?? new Date().toISOString();
  }

  await supabaseAdmin.from('payments').update(updates).eq('id', payment.id);

  await supabaseAdmin.from('payment_attempts').insert({
    payment_id: payment.id,
    event: 'webhook',
    status: nextStatus,
    metadata: body,
  });

  if (nextStatus === 'successful') {
  await supabaseAdmin
    .from('orders')
    .update({ status: 'paid' })
    .eq('id', payment.order_id);

  // NEW: settle vendor earnings
  await supabaseAdmin.rpc('settle_vendor_earnings', { p_order_id: payment.order_id });

  await supabaseAdmin.from('order_status_history').insert({
    order_id: payment.order_id,
    status: 'paid',
    note: `Payment confirmed via ${payment.provider}`,
  });

  } else if (nextStatus === 'failed' || nextStatus === 'cancelled') {
    await supabaseAdmin
      .from('payments')
      .update({ failure_reason: body.failure_reason ?? body.reason ?? state })
      .eq('id', payment.id);
  }

  // 9) Mark webhook processed
  await supabaseAdmin
    .from('payment_webhook_events')
    .update({ processed: true, processed_at: new Date().toISOString() })
    .eq('id', eventRowId);

  return res.json({ ok: true });
});

export default router;