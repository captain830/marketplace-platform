import { apiFetch } from '../lib/api';

export interface VendorOrder {
  id: string;
  status: 'pending' | 'accepted' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  subtotal: number;
  delivery_fee: number;
  commission_amount: number;
  vendor_net: number;
  tracking_number: string | null;
  tracking_url: string | null;
  accepted_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  created_at: string;
  order: {
    id: string;
    order_number: string;
    customer_name: string;
    customer_phone: string;
    customer_email: string | null;
    delivery_address: string;
    delivery_city: string | null;
    delivery_notes: string | null;
    total: number;
    created_at: string;
    status: string;
  } | null;
  store: { id: string; name: string; slug: string } | null;
  items: Array<{
    id: string;
    product_id: string;
    product_name: string;
    product_image: string | null;
    unit_price: number;
    quantity: number;
    line_total: number;
  }>;
}

export const getVendorOrders = async (): Promise<VendorOrder[]> => {
  const res = await apiFetch<{ data: VendorOrder[] }>('/vendor/orders');
  return res.data;
};

export const updateVendorOrderStatus = (
  id: string,
  payload: {
    status?: 'accepted' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
    tracking_number?: string;
    tracking_url?: string;
    note?: string;
  }
) =>
  apiFetch(`/vendor/orders/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });