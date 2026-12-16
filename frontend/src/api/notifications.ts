import { apiFetch } from '../lib/api';

export interface Notification {
  id: string;
  title: string;
  message: string | null;
  link: string | null;
  type: string;
  is_read: boolean;
  created_at: string;
}

export const getNotifications = async () => {
  const res = await apiFetch<{ data: { items: Notification[]; unread: number } }>('/notifications');
  return res.data;
};

export const markNotificationRead = (id: string) =>
  apiFetch(`/notifications/${id}/read`, { method: 'POST' });

export const markAllNotificationsRead = () =>
  apiFetch('/notifications/read-all', { method: 'POST' });