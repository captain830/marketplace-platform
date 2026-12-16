import { apiFetch } from '../lib/api';

export interface PlatformSettings {
  id: string;
  marketplace_name: string;
  default_commission_rate: number;
  currency: string;
  tax_rate: number;
  min_withdrawal_amount: number;
  withdrawal_fee: number;
  support_email: string | null;
  support_phone: string | null;
}

export interface AdminUser {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
}

export const getSettings = async (): Promise<PlatformSettings> => {
  const res = await apiFetch<{ data: PlatformSettings }>('/settings');
  return res.data;
};

export const updateSettings = (payload: Partial<PlatformSettings>) =>
  apiFetch('/settings', { method: 'PATCH', body: JSON.stringify(payload) });

export const adminListUsers = async (q = '', page = 1, limit = 50) => {
  const res = await apiFetch<{ data: { items: AdminUser[]; page: number; limit: number; total: number } }>(
    `/settings/users?q=${encodeURIComponent(q)}&page=${page}&limit=${limit}`
  );
  return res.data;
};

export const adminToggleUser = (id: string) =>
  apiFetch<{ data: { is_active: boolean } }>(`/settings/users/${id}/toggle`, { method: 'POST' });