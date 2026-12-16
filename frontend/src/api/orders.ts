import { apiFetch } from '../lib/api';

export interface OrderListItem {
  id: string;
  order_number: string;
  status: string;
  total: number;
  currency: string;
  created_at: string;
  vendor_orders: Array<{
    id: string;
    status: string;
    store: { id: string; name: string; slug: string } | null;
  }>;
}

export interface OrderDetail {
  id: string;
  order_number: string;
  status: string;
  subtotal: number;
  delivery_total: number;
  discount_total: number;
  total: number;
  currency: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  delivery_address: string;
  delivery_city: string | null;
  delivery_notes: string | null;
  created_at: string;
  vendor_orders: Array<{
    id: string;
    status: string;
    subtotal: number;
    delivery_fee: number;
    commission_amount: number;
    vendor_net: number;
    tracking_number: string | null;
    tracking_url: string | null;
    accepted_at: string | null;
    shipped_at: string | null;
    delivered_at: string | null;
    store: { id: string; name: string; slug: string; logo_url: string | null; phone: string | null } | null;
    items: Array<{
      id: string;
      product_id: string;
      product_name: string;
      product_image: string | null;
      unit_price: number;
      quantity: number;
      line_total: number;
    }>;
  }>;
}

export const getOrders = async (page = 1, limit = 12) => {
  const res = await apiFetch<{
    data: { items: OrderListItem[]; page: number; limit: number; total: number };
  }>(`/orders?page=${page}&limit=${limit}`);
  return res.data;
};

export const getOrderById = async (id: string): Promise<OrderDetail> => {
  const res = await apiFetch<{ data: OrderDetail }>(`/orders/${id}`);
  return res.data;
};

export interface CheckoutPayload {
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  delivery_address: string;
  delivery_city?: string;
  delivery_notes?: string;
}

export const submitCheckout = async (payload: CheckoutPayload) => {
  const res = await apiFetch<{ data: { order: OrderDetail } }>('/checkout', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data.order;
};

export const requestRefund = (payload: { order_id: string; amount: number; reason: string }) =>
  apiFetch('/refunds', { method: 'POST', body: JSON.stringify(payload) });

export const openDispute = (payload: { order_id: string; reason: string; description: string }) =>
  apiFetch('/disputes', { method: 'POST', body: JSON.stringify(payload) });