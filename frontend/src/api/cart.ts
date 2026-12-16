import { apiFetch } from '../lib/api';
import type { ProductImage } from '../types/marketplace';
import type { QueryClient } from '@tanstack/react-query';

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

export function optimisticAddToCartCache(
  qc: QueryClient,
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
    primary_image: { url: string; alt: string | null; is_primary: boolean } | null;
  },
  quantity: number
) {
  qc.setQueryData<CartResponse>(['cart'], (old) => {
    if (!old) return old;

    // Find existing item for this product
    const existing = old.items.find((it) => it.product_id === product.id);
    let items: CartResponse['items'];

    if (existing) {
      items = old.items.map((it) =>
        it.id === existing.id ? { ...it, quantity: it.quantity + quantity } : it
      );
    } else {
      const newItem = {
        id: `temp-${product.id}`,
        product_id: product.id,
        quantity,
        product: { ...product, primary_image: product.primary_image } as any,
      };
      items = [newItem, ...old.items];
    }

    // Recompute subtotal + groups
    const subtotal = items.reduce(
      (s, it) => s + (it.product ? it.product.price * it.quantity : 0),
      0
    );

    const storeIds = new Set<string>();
    const groups: CartResponse['groups'] = [];

    for (const it of items) {
      const s = it.product?.store;
      if (!s) continue;
      storeIds.add(s.id);
    }
    for (const sid of storeIds) {
      const groupItems = items.filter((it) => it.product?.store?.id === sid);
      if (!groupItems.length) continue;
      const firstProduct = groupItems[0]?.product;
      groups.push({
        store_id: sid,
        store_name: firstProduct?.store?.name ?? 'Store',
        items: groupItems,
        subtotal: groupItems.reduce(
          (s, it) => s + (it.product ? it.product.price * it.quantity : 0),
          0
        ),
      });
    }

    return { ...old, items, groups, subtotal };
  });
}