import { apiFetch } from '../lib/api';

export interface SubscriptionPlan {
  id: string;
  code: string;
  name: string;
  description: string | null;
  monthly_price: number;
  annual_price: number;
  product_limit: number | null;
  commission_discount: number;
  features: string[];
  sort_order: number;
}

export interface VendorSubscription {
  id: string;
  vendor_id: string;
  plan_id: string;
  status: 'active' | 'pending' | 'expired' | 'cancelled';
  billing_cycle: 'monthly' | 'annual';
  amount: number;
  currency: string;
  started_at: string;
  current_period_end: string | null;
  plan?: SubscriptionPlan;
}

export interface SubscriptionPayment {
  id: string;
  subscription_id: string;
  vendor_id: string;
  plan_id: string;
  amount: number;
  currency: string;
  status: 'pending' | 'successful' | 'failed' | 'cancelled' | 'refunded';
  paid_at: string | null;
  created_at: string;
}

export interface FeaturedListing {
  id: string;
  product_id: string;
  placement: 'home' | 'category' | 'search';
  starts_at: string;
  ends_at: string;
  amount: number;
  currency: string;
  status: 'pending' | 'active' | 'expired' | 'cancelled';
  product?: {
    id: string;
    name: string;
    slug: string;
    price: number;
    images?: { url: string; is_primary: boolean; sort_order: number }[];
  } | null;
}

export interface OwnerRevenueDashboard {
  total_revenue: number;
  breakdown: {
    commissions: number;
    subscriptions: number;
    featured_listings: number;
    advertising: number;
  };
  gmv: number;
  daily: { date: string; commission: number; subs: number; total: number }[];
}

// Public
export const getSubscriptionPlans = async (): Promise<SubscriptionPlan[]> => {
  const res = await apiFetch<{ data: SubscriptionPlan[] }>('/revenue/plans');
  return res.data;
};

// Vendor
export const getVendorSubscription = async () => {
  const res = await apiFetch<{ data: { subscription: VendorSubscription | null; payments: SubscriptionPayment[] } }>(
    '/revenue/vendor/subscription'
  );
  return res.data;
};

export const subscribeToPlan = (plan_code: string, billing_cycle: 'monthly' | 'annual' = 'monthly') =>
  apiFetch<{ data: { subscription: VendorSubscription } }>('/revenue/vendor/subscribe', {
    method: 'POST',
    body: JSON.stringify({ plan_code, billing_cycle }),
  });

export const getVendorFeatured = async (): Promise<FeaturedListing[]> => {
  const res = await apiFetch<{ data: FeaturedListing[] }>('/revenue/vendor/featured');
  return res.data;
};

export const purchaseFeatured = (payload: {
  product_id: string;
  placement: 'home' | 'category' | 'search';
  days: number;
  amount: number;
}) =>
  apiFetch<{ data: { featured_listing: FeaturedListing } }>('/revenue/vendor/feature', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

// Admin
export const getOwnerRevenueDashboard = async (): Promise<OwnerRevenueDashboard> => {
  const res = await apiFetch<{ data: OwnerRevenueDashboard }>('/revenue/admin/dashboard');
  return res.data;
};

export const completeSubscriptionPayment = (paymentId: string) =>
  apiFetch(`/revenue/admin/subscription-payments/${paymentId}/complete`, {
    method: 'POST',
  });