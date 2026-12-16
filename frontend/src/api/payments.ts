import { apiFetch } from '../lib/api';

export const initiatePayment = (
  order_id: string,
  method: 'mpesa' | 'card',
  phone?: string
) =>
  apiFetch<{
    data: {
      payment_id: string;
      provider_reference: string;
      status: string;
      message: string;
    };
  }>('/payments/initiate', {
    method: 'POST',
    body: JSON.stringify({ order_id, method, phone }),
  });

export const getPaymentStatus = (orderId: string) =>
  apiFetch<{
    data: {
      status: string;
      amount: number;
      method: string;
      paid_at: string | null;
      failure_reason: string | null;
    };
  }>(`/payments/${orderId}/status`);