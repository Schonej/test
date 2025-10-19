// File: web/src/app/dashboard/notifications/page.tsx
'use client';

import React, { useEffect, useState } from 'react';
import SectionWrapper from '@/components/layout/SectionWrapper';
import Button from '@/components/ui/Button';
import SelectInput from '@/components/ui/SelectInput';
import { useSession } from '@/lib/hooks/useSession';
import type { Notification } from '@/types/Notification';
import type { Role } from '@/stores/useAuthStore';

export default function NotificationsPage() {
  const { user, role } = useSession();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  // Admin form state
  const [message, setMessage] = useState('');
  const [targetRole, setTargetRole] = useState<Role | 'All'>('All');

  const isAdmin = ['Admin', 'SuperAdmin', 'Coach'].includes(role || '');

  useEffect(() => {
    async function fetchNotifications() {
      try {
        let url = '/api/notifications';
        if (!isAdmin && user) {
          url += `?userId=${user.id}&role=${encodeURIComponent(role || '')}`;
        }
        const res = await fetch(url);
        if (!res.ok) throw new Error('Failed to load notifications');
        const data: Notification[] = await res.json();
        setNotifications(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchNotifications();
  }, [user, role, isAdmin]);

  const handleSend = async () => {
    if (!message.trim()) return;
    try {
      await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, targetRole }),
      });
      setMessage('');
      // refetch
      setLoading(true);
      const res = await fetch('/api/notifications');
      const data: Notification[] = await res.json();
      setNotifications(data);
    } catch (err) {
      console.error('Failed to send notification', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SectionWrapper title="Your Notifications">
      <div className="space-y-6">
        {loading ? (
          <p>Loading…</p>
        ) : (
          <ul className="space-y-4">
            {notifications.length > 0 ? (
              notifications.map(n => (
                <li key={n.id} className="border rounded p-3 bg-white dark:bg-zinc-800">
                  <p className="text-sm">{n.message}</p>
                  <p className="text-xs text-gray-500">{new Date(n.createdAt).toLocaleString()}</p>
                </li>
              ))
            ) : (
              <p>No notifications.</p>
            )}
          </ul>
        )}

        {isAdmin && (
          <div className="pt-6 border-t">
            <h2 className="text-lg font-semibold">Send Notification</h2>
            <SelectInput
              label="Target Role"
              value={targetRole}
              onChange={(val) => setTargetRole(val as Role | 'All')}
              options={[
                { label: 'All Users', value: 'All' },
                { label: 'Admin', value: 'Admin' },
                { label: 'Coach', value: 'Coach' },
                { label: 'Wrestler', value: 'Wrestler' },
                { label: 'Parent', value: 'Parent' },
              ]}
            />
            <textarea
              rows={4}
              className="w-full p-2 border rounded"
              placeholder="Enter notification message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <Button onClick={handleSend} className="mt-4">
              Send
            </Button>
          </div>
        )}
      </div>
    </SectionWrapper>
  );
}
