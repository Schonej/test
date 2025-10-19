import { authorizedFetch } from '@/lib/api/client';

export interface Notification {
  id: number;
  subject?: string | null;
  message: string;
  status?: string | null;
  createdAt: string;
  userId?: number | null;
  senderId?: number | null;
  tournamentId?: number | null;
}

export async function getMyNotifications(): Promise<Notification[]> {
  return authorizedFetch<Notification[]>('/notifications');
}

export async function markNotificationRead(id: number): Promise<Notification> {
  return authorizedFetch<Notification>(`/notifications/${id}/read`, {
    method: 'PATCH',
  });
}

export async function sendNotificationToUsers(
  userIds: number[],
  title: string,
  body: string,
  type?: string,
  data?: Record<string, unknown>
): Promise<{ message: string; count: number }> {
  return authorizedFetch<{ message: string; count: number }>('/notifications/send', {
    method: 'POST',
    body: JSON.stringify({ userIds, title, body, type, data }),
  });
}

export async function broadcastTournamentNotification(
  tournamentId: number,
  title: string,
  body: string,
  type?: string,
  data?: Record<string, unknown>
): Promise<{ message: string; tournamentId: number; recipients: number; sent: number }> {
  return authorizedFetch<{ message: string; tournamentId: number; recipients: number; sent: number }>(
    `/notifications/tournaments/${tournamentId}/broadcast`,
    {
      method: 'POST',
      body: JSON.stringify({ title, body, type, data }),
    }
  );
}
