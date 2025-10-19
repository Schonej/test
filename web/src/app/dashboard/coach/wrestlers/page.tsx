// File: web/src/app/dashboard/coach/wrestlers/page.tsx
'use client';

import React, { useEffect, useState } from 'react';
import SectionWrapper from '@/components/layout/SectionWrapper';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import TextInput from '@/components/ui/TextInput';
import { useSession } from '@/lib/hooks/useSession';
import type { Wrestler } from '@/types/Wrestler';

// Define editable fields separately
interface EditValues {
  first_name?: string;
  last_name?: string;
  weight_class?: string;
  division?: string;
  school?: string; // school name only
}

export default function CoachWrestlersPage() {
  const { user, role } = useSession();
  const [wrestlers, setWrestlers] = useState<Wrestler[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal / overlay state
  const [selected, setSelected] = useState<Wrestler | null>(null);
  const [notification, setNotification] = useState<string>('');
  const [sending, setSending] = useState(false);

  // Inline edit state
  const [editMode, setEditMode] = useState(false);
  const [editValues, setEditValues] = useState<EditValues>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function fetchTeamWrestlers() {
      try {
        if (!user || role !== 'Coach' || !user.team?.id) {
          setError('No team assigned or unauthorized.');
          return;
        }
        const res = await fetch(`/api/wrestlers?team_id=${user.team.id}`);
        if (!res.ok) throw new Error('Failed to load wrestlers');
        const data: Wrestler[] = await res.json();
        setWrestlers(data);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.error('Error fetching wrestlers:', message);
        setError(message || 'Unexpected error');
      } finally {
        setLoading(false);
      }
    }
    fetchTeamWrestlers();
  }, [user, role]);

  const handleSendNotification = async () => {
    if (!notification.trim() || !selected) return;
    setSending(true);
    try {
      await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: notification,
          userId: selected.id,
          targetRole: 'Wrestler',
        }),
      });
      setNotification('');
      alert('Notification sent');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('Failed to send notification:', message);
      alert('Error sending notification');
    } finally {
      setSending(false);
    }
  };

  const startEdit = () => {
    if (!selected) return;
    setEditValues({
      first_name: selected.first_name,
      last_name: selected.last_name,
      weight_class: selected.weight_class,
      division: selected.division,
      school: selected.school?.name || '',
    });
    setEditMode(true);
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/wrestlers/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editValues),
      });
      if (!res.ok) throw new Error('Failed to save changes');
      const updated: Wrestler = await res.json();
      setWrestlers(ws => ws.map(w => (w.id === updated.id ? updated : w)));
      setSelected(updated);
      setEditMode(false);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('Save failed:', message);
      alert('Error saving changes');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SectionWrapper title="My Wrestlers">
      {loading && <LoadingSpinner />}
      {error && <p className="text-red-500">{error}</p>}

      {!loading && !error && wrestlers.length === 0 && (
        <p className="text-gray-500 italic">No wrestlers found for your team.</p>
      )}

      {!loading && !error && wrestlers.length > 0 && (
        <ul className="space-y-4">
          {wrestlers.map(w => (
            <li key={w.id}>
              <Card
                className="p-4 hover:shadow-md cursor-pointer"
                onClick={() => {
                  setSelected(w);
                  setEditMode(false);
                }}
              >
                <p className="font-semibold">{w.full_name}</p>
                <p className="text-sm text-gray-500">
                  {w.weight_class} / {w.division}
                </p>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {selected && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-zinc-800 rounded-lg p-6 max-w-md w-full shadow-lg">
            <h2 className="text-xl font-bold mb-4">{selected.full_name}</h2>

            {editMode ? (
              <div className="space-y-4">
                <TextInput
                  label="First Name"
                  value={editValues.first_name || ''}
                  onChange={val => setEditValues(ev => ({ ...ev, first_name: val }))}
                />
                <TextInput
                  label="Last Name"
                  value={editValues.last_name || ''}
                  onChange={val => setEditValues(ev => ({ ...ev, last_name: val }))}
                />
                <TextInput
                  label="Weight Class"
                  value={editValues.weight_class || ''}
                  onChange={val => setEditValues(ev => ({ ...ev, weight_class: val }))}
                />
                <TextInput
                  label="Division"
                  value={editValues.division || ''}
                  onChange={val => setEditValues(ev => ({ ...ev, division: val }))}
                />
                <TextInput
                  label="School"
                  value={editValues.school || ''}
                  onChange={val => setEditValues(ev => ({ ...ev, school: val }))}
                />
                <div className="flex justify-end space-x-2">
                  <Button
                    variant="secondary"
                    onClick={() => setEditMode(false)}
                    disabled={saving}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    onClick={handleSave}
                    disabled={saving}
                  >
                    {saving ? 'Saving…' : 'Save'}
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-2 text-sm">
                  <p><strong>Weight Class:</strong> {selected.weight_class}</p>
                  <p><strong>Division:</strong> {selected.division}</p>
                  <p><strong>School:</strong> {selected.school?.name || '—'}</p>
                  <p><strong>Team:</strong> {selected.team?.name || '—'}</p>
                  <p><strong>Record:</strong> {selected.win_count}W - {selected.loss_count}L</p>
                </div>

                <div className="mt-4">
                  <textarea
                    rows={3}
                    placeholder="Send notification to this wrestler"
                    value={notification}
                    onChange={e => setNotification(e.target.value)}
                    className="w-full p-2 border rounded"
                  />
                </div>
                <div className="mt-4 flex justify-between space-x-2">
                  <Button
                    variant="primary"
                    onClick={handleSendNotification}
                    disabled={sending || !notification.trim()}
                  >
                    {sending ? 'Sending…' : 'Send'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={startEdit}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => setSelected(null)}
                  >
                    Close
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </SectionWrapper>
  );
}
