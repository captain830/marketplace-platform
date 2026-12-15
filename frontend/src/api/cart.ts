import { apiFetch } from '../lib/api';
import type { ProductImage } from '../types/marketplace';

export interface CartItem {
  id: string;
  product_id: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    compare_at_price: number | null;
    currency: string;
    stock: number;
    is_active: boolean;
    store: { id: string; name: string; slug: string; status: string; vendor_id: string } | null;
    primary_image: ProductImage | null;
  } | null;
}

export interface CartGroup {
  store_id: string;
  store_name: string;
  items: CartItem[];
  subtotal: number;
}

export interface CartResponse {
  items: CartItem[];
  groups: CartGroup[];
  subtotal: number;
  currency: string;
}

export const getCart = async (): Promise<CartResponse> => {
  const res = await apiFetch<{ data: CartResponse }>('/cart');
  return res.data;
};

export const addToCart = (product_id: string, quantity = 1) =>
  apiFetch<{ data: { added: boolean; quantity: number } }>('/cart', {
    method: 'POST',
    body: JSON.stringify({ product_id, quantity }),
  });

export const updateCartItem = (itemId: string, quantity: number) =>
  apiFetch(`/cart/${itemId}`, {
    method: 'PATCH',
    body: JSON.stringify({ quantity }),
  });

export const removeCartItem = (itemId: string) =>
  apiFetch(`/cart/${itemId}`, { method: 'DELETE' });

export const clearCart = () => apiFetch('/cart', { method: 'DELETE' });