import axios from 'axios';
import crypto from 'crypto';
import { env } from '../../config/env';
import type {
  PaymentProvider,
  InitiatePaymentParams,
  InitiatePaymentResult,
  VerifyPaymentResult,
  InitiatePayoutParams,
  InitiatePayoutResult,
} from './provider';

const BASE_URL = 'https://payment.intasend.com/api/v1'; // same base for sandbox + live; env decides keys

function client() {
  return axios.create({
    baseURL: BASE_URL,
    headers: {
      Authorization: `Bearer ${env.INTASEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    timeout: 30_000,
  });
}

export const intasendProvider: PaymentProvider = {
  name: 'intasend',

  async initiatePayment(params: InitiatePaymentParams): Promise<InitiatePaymentResult> {
    const body = {
      public_key: env.INTASEND_PUBLISHABLE_KEY,
      amount: String(params.amount),
      currency: params.currency || 'KES',
      email: params.email || `${params.userId}@marketplace.local`,
      phone_number: params.phone,
      api_ref: params.paymentId, // our reference — appears in webhook
      narrative: params.narration || `Order ${params.orderNumber}`,
      // STK push for M-Pesa
      method: 'MPESA',
    };

    const res = await client().post('/payment/mpesa-stk-push/', body);
    const data = res.data;

    // IntaSend response: { invoice: { invoice_id, state, ... }, ... }
    const invoiceId = data?.invoice?.invoice_id ?? data?.invoice_id ?? '';
    const state = data?.invoice?.state ?? data?.state ?? 'PENDING';

    return {
      providerReference: invoiceId,
      status: state === 'COMPLETE' ? 'successful' : 'pending',
      raw: data,
    };
  },

  async verifyPayment(providerReference: string): Promise<VerifyPaymentResult> {
    const res = await client().get(`/payment/status/${providerReference}/`);
    const d = res.data;

    const state = d?.state ?? d?.invoice?.state ?? 'PENDING';
    let status: VerifyPaymentResult['status'] = 'pending';
    if (state === 'COMPLETE' || state === 'SUCCESS') status = 'successful';
    else if (state === 'FAILED') status = 'failed';
    else if (state === 'CANCELED' || state === 'CANCELLED') status = 'cancelled';
    else if (state === 'PROCESSING') status = 'processing';

    return {
      providerReference,
      status,
      amount: Number(d?.amount ?? d?.invoice?.amount ?? 0),
      currency: d?.currency ?? 'KES',
      phone: d?.phone_number ?? d?.invoice?.phone_number,
      paidAt: d?.completed_at ?? d?.invoice?.completed_at,
      raw: d,
    };
  },

  verifyWebhook(signature: string, rawBody: string): boolean {
    // IntaSend sends a "challenge" or signature in the header
    // Simplest check: header contains HMAC-SHA256 of the raw body keyed by webhook secret
    try {
      if (!env.INTASEND_WEBHOOK_SECRET || !signature) return false;
      const computed = crypto
        .createHmac('sha256', env.INTASEND_WEBHOOK_SECRET)
        .update(rawBody)
        .digest('hex');
      return crypto.timingSafeEqual(
        Buffer.from(computed, 'hex'),
        Buffer.from(signature, 'hex')
      );
    } catch {
      return false;
    }
  },

  async initiatePayout(params: InitiatePayoutParams): Promise<InitiatePayoutResult> {
    const body = {
      currency: params.currency || 'KES',
      transactions: [
        {
          account: params.phone,
          amount: String(params.amount),
          narration: params.narration || 'Marketplace payout',
          reference: params.reference,
        },
      ],
    };
    const res = await client().post('/send-money/initiate/', body);
    const d = res.data;
    return {
      providerReference: d?.tracking_id ?? d?.transactions?.[0]?.reference ?? '',
      status: 'pending',
      raw: d,
    };
  },

  async getTransactionStatus(providerReference: string): Promise<VerifyPaymentResult> {
    return this.verifyPayment(providerReference);
  },
};