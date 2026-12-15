import { supabaseAdmin } from './supabase';

export const STORAGE_BUCKETS = {
  PRODUCT_IMAGES: 'product-images',
  STORE_ASSETS: 'store-assets',
  VENDOR_DOCS: 'vendor-documents',
} as const;

export async function ensureBucketExists(bucket: string, isPublic = true) {
  const { data: existing } = await supabaseAdmin.storage.getBucket(bucket);
  if (existing) return;

  await supabaseAdmin.storage.createBucket(bucket, {
    public: isPublic,
    fileSizeLimit: '5MB',
  });
}