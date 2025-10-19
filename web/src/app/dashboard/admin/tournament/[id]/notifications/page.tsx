// web/src/app/dashboard/admin/tournament/[id]/notifications/page.tsx
'use client';

import React, { useEffect, useState, ChangeEvent } from 'react';
import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { Textarea } from '@/components/ui/textarea';
import { useSession } from '@/lib/hooks/useSession';
import {
  getMyNotifications,
  sendNotificationToUsers,
  broadcastTournamentNotification,
  type Notification,
} from '@/lib/api/notification';

export default function NotificationsPage() {
  const { user, role } = useSession();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftMessage, setDraftMessage] = useState('');
  const [broadcastTid, setBroadcastTid] = useState<string>(''); // optional tournamentId
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const canSend = ['Coach', 'Admin', 'SuperAdmin', 'Staff'].includes(role || '');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getMyNotifications();
        if (active) setNotifications(data);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load notifications');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const send = async () => {
    if (!draftTitle || !draftMessage) return;
    if (!user?.id) return;

    setLoading(true);
    setError(null);
    try {
      if (canSend && broadcastTid.trim().length > 0) {
        // Broadcast to tournament registrants
        await broadcastTournamentNotification(Number(broadcastTid), draftTitle, draftMessage);
      } else {
        // Send to myself (nice for testing and for non-senders)
        await sendNotificationToUsers([user.id], draftTitle, draftMessage);
      }
      // Refresh my inbox
      const latest = await getMyNotifications();
      setNotifications(latest);
      setDraftTitle('');
      setDraftMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send notification');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageWrapper>
      <SectionHeader title="Notifications" subtitle="Your notifications center" />

      {canSend && (
        <Card className="mb-6">
          <div className="p-4 space-y-4">
            <h3 className="text-lg font-semibold">Create Notification</h3>

            <input
              type="text"
              placeholder="Notification Title"
              value={draftTitle}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setDraftTitle(e.target.value)}
              className="border rounded p-2 w-full"
            />

            <Textarea
              placeholder="Your message"
              value={draftMessage}
              onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setDraftMessage(e.target.value)}
              className="w-full"
            />

            <div className="flex items-center gap-3">
              <input
                type="number"
                inputMode="numeric"
                placeholder="Tournament ID (optional)"
                value={broadcastTid}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setBroadcastTid(e.target.value)}
                className="border rounded p-2 w-56"
              />
              <span className="text-sm text-gray-500">
                Leave empty to send to yourself (good for testing).
              </span>
            </div>

            <div className="flex items-center gap-3">
              <Button onClick={send} disabled={!draftTitle || !draftMessage || loading}>
                {loading ? 'Sending…' : 'Send'}
              </Button>
              {error && <span className="text-red-500 text-sm">{error}</span>}
            </div>
          </div>
        </Card>
      )}

      <div className="space-y-4">
        {notifications.map(({ id, subject, message, createdAt }) => (
          <Card key={id}>
            <div className="p-4">
              <h4 className="text-md font-medium">{subject ?? 'Notification'}</h4>
              <p className="mt-2">{message}</p>
              <p className="text-xs text-gray-500 mt-2">
                Sent at {new Date(createdAt).toLocaleString()}
              </p>
            </div>
          </Card>
        ))}
        {notifications.length === 0 && (
          <p className="text-gray-500 italic">No notifications yet.</p>
        )}
      </div>
    </PageWrapper>
  );
}
