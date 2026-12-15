export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  parent_id: string | null;
  sort_order?: number;
  children?: Category[];
}

export interface StoreSummary {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  status?: string;
}

export interface ProductImage {
  id?: string;
  url: string;
  alt: string | null;
  is_primary: boolean;
  sort_order?: number;
}

export interface ProductListItem {
  id: string;
  name: string;
  slug: string;
  price: number;
  compare_at_price: number | null;
  currency: string;
  stock: number;
  brand: string | null;
  rating_avg: number;
  rating_count: number;
  is_featured: boolean;
  created_at: string;
  store: StoreSummary | null;
  category?: { id: string; name: string; slug: string } | null;
  primary_image: ProductImage | null;
}

export interface ProductVariant {
  id: string;
  name: string;
  value: string;
  price_delta: number;
  stock: number;
  sku: string | null;
}

export interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  compare_at_price: number | null;
  currency: string;
  sku: string | null;
  brand: string | null;
  stock: number;
  rating_avg: number;
  rating_count: number;
  is_featured: boolean;
  created_at: string;
  views_count: number;
  store: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    logo_url: string | null;
    banner_url: string | null;
    status: string;
    city: string | null;
    phone: string | null;
  } | null;
  category: { id: string; name: string; slug: string } | null;
  images: ProductImage[];
  variants: ProductVariant[];
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}