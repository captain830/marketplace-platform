import { apiFetch } from '../lib/api';

export interface Refund {
  id: string;
  order_id: string;
  user_id: string;
  amount: number;
  currency: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'processed';
  admin_notes: string | null;
  created_at: string;
  order?: { order_number: string; total: number } | null;
  user?: { email: string } | null;
}

export interface Dispute {
  id: string;
  order_id: string;
  user_id: string;
  reason: string;
  description: string | null;
  status: string;
  resolution: string | null;
  refund_amount: number | null;
  created_at: string;
  order?: { order_number: string } | null;
  user?: { email: string } | null;
}

export const adminListRefunds = async (status = 'pending'): Promise<Refund[]> => {
  const res = await apiFetch<{ data: Refund[] }>(`/refunds/admin/all?status=${status}`);
  return res.data;
};

export const adminApproveRefund = (id: string) =>
  apiFetch(`/refunds/admin/${id}/approve`, { method: 'POST' });

export const adminRejectRefund = (id: string, reason: string) =>
  apiFetch(`/refunds/admin/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });

export const adminListDisputes = async (status = 'open'): Promise<Dispute[]> => {
  const res = await apiFetch<{ data: Dispute[] }>(`/disputes/admin/all?status=${status}`);
  return res.data;
};

export const adminResolveDispute = (
  id: string,
  payload: { resolution: string; refund_amount?: number; notes?: string }
) =>
  apiFetch(`/disputes/admin/${id}/resolve`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });