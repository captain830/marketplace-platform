import { apiFetch } from '../lib/api';

export interface Review {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  is_verified_purchase: boolean;
  created_at: string;
  user?: { full_name: string | null } | null;
  product?: any;
}

export const getProductReviews = async (productId: string): Promise<Review[]> => {
  const res = await apiFetch<{ data: Review[] }>(`/reviews/product/${productId}`);
  return res.data;
};

export const getMyReviews = async (): Promise<Review[]> => {
  const res = await apiFetch<{ data: Review[] }>('/reviews/me');
  return res.data;
};

export const createReview = (payload: { product_id: string; rating: number; title?: string; comment?: string }) =>
  apiFetch<{ data: { review: Review } }>('/reviews', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const deleteReview = (id: string) =>
  apiFetch(`/reviews/${id}`, { method: 'DELETE' });