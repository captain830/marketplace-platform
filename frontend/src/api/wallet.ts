import { apiFetch } from '../lib/api';

export interface FinancialAccount {
  id: string;
  vendor_id: string | null;
  account_type: 'vendor' | 'platform' | 'customer';
  currency: string;
  available_balance: number;
  pending_balance: number;
  total_earned: number;
  total_withdrawn: number;
}

export interface LedgerEntry {
  id: string;
  transaction_id: string;
  account_id: string;
  order_id: string | null;
  vendor_order_id: string | null;
  vendor_id: string | null;
  transaction_type: string;
  amount: number;
  currency: string;
  status: string;
  reference: string | null;
  description: string | null;
  created_at: string;
}

export interface PayoutRequest {
  id: string;
  vendor_id: string;
  amount: number;
  fee: number;
  net_amount: number;
  currency: string;
  payout_phone: string;
  status: 'pending' | 'approved' | 'rejected' | 'processing' | 'completed' | 'failed';
  admin_notes: string | null;
  provider_reference: string | null;
  created_at: string;
  completed_at: string | null;
  vendor?: { id: string; business_name: string; business_email: string | null; business_phone: string | null } | null;
}

export const getWalletMe = async () => {
  const res = await apiFetch<{
    data: {
      vendor_id: string;
      account: FinancialAccount;
      ledger: LedgerEntry[];
      payouts: PayoutRequest[];
    };
  }>('/wallet/me');
  return res.data;
};

export const requestWithdrawal = (payload: { amount: number; payout_phone: string; notes?: string }) =>
  apiFetch<{ data: { payout_request: PayoutRequest } }>('/wallet/me/withdraw', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const adminListPayouts = async (status = 'pending', page = 1, limit = 50) => {
  const res = await apiFetch<{ data: { items: PayoutRequest[]; page: number; limit: number; total: number } }>(
    `/wallet/admin/payouts?status=${status}&page=${page}&limit=${limit}`
  );
  return res.data;
};

export const adminApprovePayout = (id: string) =>
  apiFetch(`/wallet/admin/payouts/${id}/approve`, { method: 'POST' });

export const adminRejectPayout = (id: string, reason: string) =>
  apiFetch(`/wallet/admin/payouts/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });

export const adminCompletePayout = (id: string, providerReference?: string) =>
  apiFetch(`/wallet/admin/payouts/${id}/complete`, {
    method: 'POST',
    body: JSON.stringify({ provider_reference: providerReference }),
  });

export const adminListLedger = async (page = 1, limit = 50) => {
  const res = await apiFetch<{ data: { items: LedgerEntry[]; page: number; limit: number; total: number } }>(
    `/wallet/admin/ledger?page=${page}&limit=${limit}`
  );
  return res.data;
};