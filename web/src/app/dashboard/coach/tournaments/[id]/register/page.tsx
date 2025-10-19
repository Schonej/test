'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from '@/lib/hooks/useSession';
import Button from '@/components/ui/Button';
import type { Wrestler } from '@/types/Wrestler';

export default function CoachWrestlerRegistrationPage() {
  const { id } = useParams<{ id: string }>();
  const tournamentId = Number(id);
  const router = useRouter();
  const { user } = useSession();
  const teamId = user?.roles?.includes('Coach') ? user.team?.id ?? null : null;

  const [wrestlers, setWrestlers] = useState<Wrestler[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);

  // Fetch your team’s wrestlers
  useEffect(() => {
    if (!teamId) return;
    fetch(`/api/wrestlers?team_id=${teamId}`)
      .then(r => r.json())
      .then(setWrestlers)
      .catch(console.error);
  }, [teamId]);

  // Toggle a wrestler in the Set
  const toggle = (wid: number) => {
    setSelectedIds(prev => {
      const nextSet = new Set(prev);
      if (nextSet.has(wid)) {
        nextSet.delete(wid);
      } else {
        nextSet.add(wid);
      }
      return nextSet;
    });
  };

  const handleBatchRegister = async () => {
    if (selectedIds.size === 0) {
      alert('Select at least one wrestler');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `/api/tournaments/${tournamentId}/register`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            wrestler_ids: Array.from(selectedIds),
          }),
        }
      );
      if (!res.ok) throw new Error(await res.text());
      router.replace(`/dashboard/coach/tournament/${tournamentId}`);
    } catch (err) {
      console.error('Batch registration failed:', err);
      alert('❌ Registration failed, try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-lg mx-auto">
      <h2 className="text-2xl font-bold">Register Wrestlers</h2>

      <div className="border rounded p-4 max-h-80 overflow-y-auto">
        {wrestlers.length === 0 ? (
          <p className="text-gray-500">No wrestlers found on your team.</p>
        ) : (
          wrestlers.map(w => (
            <label
              key={w.id}
              className={`flex items-center space-x-3 p-2 rounded cursor-pointer hover:bg-gray-100 dark:hover:bg-zinc-700 ${
                selectedIds.has(w.id)
                  ? 'bg-blue-100 dark:bg-blue-900'
                  : ''
              }`}
            >
              <input
                type="checkbox"
                checked={selectedIds.has(w.id)}
                onChange={() => toggle(w.id)}
                className="form-checkbox h-4 w-4 text-blue-600"
              />
              <span>
                {w.first_name} {w.last_name}{' '}
                <em className="text-xs text-gray-500">({w.weight_class})</em>
              </span>
            </label>
          ))
        )}
      </div>

      <Button
        onClick={handleBatchRegister}
        disabled={loading || selectedIds.size === 0}
      >
        {loading
          ? 'Registering…'
          : `Register ${selectedIds.size} Selected`}
      </Button>
    </div>
  );
}
