import { apiFetch } from '../lib/api';
import type { ProductImage } from '../types/marketplace';

export interface VendorMe {
  vendor: {
    id: string;
    user_id: string;
    business_name: string;
    business_email: string | null;
    business_phone: string | null;
    description: string | null;
    status: 'pending' | 'approved' | 'rejected' | 'suspended';
    rejection_reason: string | null;
    store: {
      id: string;
      name: string;
      slug: string;
      description: string | null;
      logo_url: string | null;
      banner_url: string | null;
      phone: string | null;
      email: string | null;
      address: string | null;
      city: string | null;
      status: string;
    } | null;
    settings: {
      payout_phone: string | null;
      default_delivery_fee: number;
      free_delivery_threshold: number | null;
      return_policy: string | null;
      shipping_policy: string | null;
    } | null;
    documents: Array<{
      id: string;
      doc_type: string;
      file_url: string;
      file_name: string | null;
      status: string;
    }>;
  };
}

export interface VendorDocument {
  id: string;
  vendor_id: string;
  doc_type: string;
  file_url: string;
  file_name: string | null;
  status: 'pending' | 'approved' | 'rejected';
  review_notes: string | null;
  uploaded_at: string;
}

export const getVendorDocuments = async (): Promise<VendorDocument[]> => {
  const res = await apiFetch<{ data: VendorDocument[] }>('/vendor/documents');
  return res.data;
};

export const addVendorDocument = (payload: { doc_type: string; file_url: string; file_name?: string }) =>
  apiFetch<{ data: { document: VendorDocument } }>('/vendor/documents', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const getVendorMe = async (): Promise<VendorMe> => {
  const res = await apiFetch<{ data: VendorMe }>('/vendor/me');
  return res.data;
};

export const vendorApply = (payload: {
  business_name: string;
  business_email?: string;
  business_phone: string;
  description?: string;
  store_name: string;
  store_description?: string;
  store_city?: string;
}) => apiFetch('/vendor/apply', { method: 'POST', body: JSON.stringify(payload) });

export const updateVendorStore = (payload: Record<string, unknown>) =>
  apiFetch('/vendor/store', { method: 'PATCH', body: JSON.stringify(payload) });

export const updateVendorSettings = (payload: Record<string, unknown>) =>
  apiFetch('/vendor/settings', { method: 'PATCH', body: JSON.stringify(payload) });

export interface VendorProduct {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  compare_at_price: number | null;
  stock: number;
  brand: string | null;
  sku: string | null;
  is_active: boolean;
  is_featured: boolean;
  created_at: string;
  rating_avg: number;
  rating_count: number;
  category: { id: string; name: string; slug: string } | null;
  primary_image: ProductImage | null;
  images?: ProductImage[];
}

export const getVendorProducts = async (): Promise<VendorProduct[]> => {
  const res = await apiFetch<{ data: VendorProduct[] }>('/vendor/products');
  return res.data;
};

export const createVendorProduct = (payload: Record<string, unknown>) =>
  apiFetch<{ data: { product: VendorProduct } }>('/vendor/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateVendorProduct = (id: string, payload: Record<string, unknown>) =>
  apiFetch<{ data: { product: VendorProduct } }>(`/vendor/products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });


export const deleteVendorProduct = (id: string) =>
  apiFetch(`/vendor/products/${id}`, { method: 'DELETE' });

export const addProductImage = (
  productId: string,
  payload: { url: string; alt?: string; is_primary?: boolean }
) =>
  apiFetch(`/vendor/products/${productId}/images`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const removeProductImage = (productId: string, imageId: string) =>
  apiFetch(`/vendor/products/${productId}/images/${imageId}`, { method: 'DELETE' });

export interface SignedUpload {
  upload_url: string;
  token: string;
  path: string;
  public_url: string;
  bucket: string;
}

export const signUpload = (bucket: 'product-images' | 'store-assets' | 'vendor-documents', filename: string) =>
  apiFetch<{ data: SignedUpload }>('/uploads/sign', {
    method: 'POST',
    body: JSON.stringify({ bucket, filename }),
  });

// Admin
export interface AdminVendor {
  id: string;
  business_name: string;
  business_email: string | null;
  business_phone: string | null;
  description: string | null;
  status: string;
  rejection_reason: string | null;
  created_at: string;
  user_id: string;
  user: { id: string; email: string; full_name: string | null; phone: string | null } | null;
  store: { id: string; name: string; slug: string; status: string; city: string | null } | null;
  documents: Array<{ id: string; doc_type: string; file_url: string; status: string }>;
}

export const adminListVendors = async (status = 'pending'): Promise<AdminVendor[]> => {
  const res = await apiFetch<{ data: AdminVendor[] }>(`/admin/vendors?status=${status}`);
  return res.data;
};

export const adminApproveVendor = (id: string) =>
  apiFetch(`/admin/vendors/${id}/approve`, { method: 'POST' });

export const adminRejectVendor = (id: string, reason: string) =>
  apiFetch(`/admin/vendors/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });

export const adminSuspendVendor = (id: string, reason?: string) =>
  apiFetch(`/admin/vendors/${id}/suspend`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });