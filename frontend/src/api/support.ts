import { apiFetch } from '../lib/api';

export interface SupportTicket {
  id: string;
  ticket_number: string;
  subject: string;
  category: string;
  priority: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  order_id: string | null;
  order?: { id: string; order_number: string } | null;
  user?: { email: string; full_name: string | null } | null;
  created_at: string;
}

export interface SupportMessage {
  id: string;
  ticket_id: string;
  sender_id: string;
  sender_role: string;
  message: string;
  created_at: string;
  sender?: { full_name: string | null; email: string } | null;
}

export const getMyTickets = async (): Promise<SupportTicket[]> => {
  const res = await apiFetch<{ data: SupportTicket[] }>('/support');
  return res.data;
};

export const createTicket = (payload: {
  subject: string;
  category: string;
  priority: string;
  order_id?: string | null;
  message: string;
}) => apiFetch<{ data: { ticket: SupportTicket } }>('/support', { method: 'POST', body: JSON.stringify(payload) });

export const getTicket = async (id: string) => {
  const res = await apiFetch<{ data: { ticket: SupportTicket; messages: SupportMessage[] } }>(`/support/${id}`);
  return res.data;
};

export const sendTicketMessage = (id: string, message: string) =>
  apiFetch(`/support/${id}/messages`, { method: 'POST', body: JSON.stringify({ message }) });

export const adminListTickets = async (status = 'open') => {
  const res = await apiFetch<{ data: { items: SupportTicket[]; page: number; limit: number; total: number } }>(
    `/support/admin/all?status=${status}`
  );
  return res.data;
};

export const adminUpdateTicketStatus = (id: string, status: string) =>
  apiFetch(`/support/admin/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });