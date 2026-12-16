import { apiFetch } from '../lib/api';

export interface VendorAnalytics {
  total_revenue: number;
  total_orders: number;
  completed_orders: number;
  daily: { date: string; revenue: number; orders: number }[];
  top_products: { name: string; qty: number; revenue: number }[];
}

export interface AdminAnalytics {
  total_gmv_30d: number;
  total_orders_30d: number;
  vendors: { total: number; approved: number; pending: number };
  products: { total: number; active: number };
  customers: number;
  daily: { date: string; revenue: number; orders: number }[];
}

export const getVendorAnalytics = async (): Promise<VendorAnalytics> => {
  const res = await apiFetch<{ data: VendorAnalytics }>('/analytics/vendor');
  return res.data;
};

export const getAdminAnalytics = async (): Promise<AdminAnalytics> => {
  const res = await apiFetch<{ data: AdminAnalytics }>('/analytics/admin');
  return res.data;
};