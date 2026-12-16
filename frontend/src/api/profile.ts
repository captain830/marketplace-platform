import { apiFetch } from '../lib/api';

export interface ProfileData {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  role: string;
}

export interface Address {
  id: string;
  label: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  county: string | null;
  postal_code: string | null;
  country: string;
  is_default: boolean;
}

export const getProfile = async (): Promise<ProfileData> => {
  const res = await apiFetch<{ data: ProfileData }>('/profile');
  return res.data;
};

export const updateProfile = (payload: { full_name?: string; phone?: string; avatar_url?: string }) =>
  apiFetch('/profile', { method: 'PATCH', body: JSON.stringify(payload) });

export const getAddresses = async (): Promise<Address[]> => {
  const res = await apiFetch<{ data: Address[] }>('/profile/addresses');
  return res.data;
};

export const createAddress = (payload: Partial<Address>) =>
  apiFetch<{ data: { address: Address } }>('/profile/addresses', { method: 'POST', body: JSON.stringify(payload) });

export const updateAddress = (id: string, payload: Partial<Address>) =>
  apiFetch(`/profile/addresses/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });

export const deleteAddress = (id: string) =>
  apiFetch(`/profile/addresses/${id}`, { method: 'DELETE' });