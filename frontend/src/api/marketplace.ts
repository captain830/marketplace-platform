import { apiFetch } from '../lib/api';
import type {
  Category,
  Paginated,
  ProductDetail,
  ProductListItem,
} from '../types/marketplace';

export async function getCategories(): Promise<Category[]> {
  const res = await apiFetch<{ data: Category[] }>('/categories');
  return res.data;
}

export interface ProductQuery {
  q?: string;
  category?: string;
  store?: string;
  min_price?: number;
  max_price?: number;
  rating?: number;
  in_stock?: boolean;
  featured?: boolean;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'popular' | 'rating';
  page?: number;
  limit?: number;
}

export async function getProducts(
  query: ProductQuery = {}
): Promise<Paginated<ProductListItem>> {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      params.set(k, String(v));
    }
  });
  const qs = params.toString();
  const res = await apiFetch<{ data: Paginated<ProductListItem> }>(
    `/products${qs ? `?${qs}` : ''}`
  );
  return res.data;
}

export async function getProductBySlug(
  slug: string
): Promise<{ product: ProductDetail; related: ProductListItem[] }> {
  const res = await apiFetch<{
    data: { product: ProductDetail; related: ProductListItem[] };
  }>(`/products/${slug}`);
  return res.data;
}

export async function getStoreBySlug(slug: string): Promise<{
  store: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    logo_url: string | null;
    banner_url: string | null;
    phone: string | null;
    email: string | null;
    city: string | null;
    address: string | null;
  };
  products: ProductListItem[];
}> {
  const res = await apiFetch<{ data: any }>(`/stores/${slug}`);
  return res.data;
}

export interface WishlistItem {
  id: string;
  product_id: string;
  created_at: string;
  product: ProductListItem | null;
}

export async function getWishlist(): Promise<WishlistItem[]> {
  const res = await apiFetch<{ data: WishlistItem[] }>('/wishlist');
  return res.data;
}

export async function addToWishlist(product_id: string) {
  return apiFetch('/wishlist', {
    method: 'POST',
    body: JSON.stringify({ product_id }),
  });
}

export async function removeFromWishlist(product_id: string) {
  return apiFetch(`/wishlist/${product_id}`, { method: 'DELETE' });
}