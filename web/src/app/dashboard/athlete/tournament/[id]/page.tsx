// web/src/app/dashboard/athlete/tournament/[id]/page.tsx
'use client';

import React, { useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useTournamentStore } from '@/stores/useTournamentStore';
import { useAuthStore } from '@/stores/useAuthStore';
import TournamentHeader from '@/components/tournament/TournamentHeader';
import MatchList from '@/components/match/matchList';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

export default function AthleteTournamentPage() {
  const { id } = useParams();
  const tournamentId = Number(id);

  const { tournament, fetchTournamentById, loading } = useTournamentStore();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (tournamentId) {
      fetchTournamentById(tournamentId);
    }
  }, [tournamentId]);

  if (loading) return <LoadingSpinner />;
  if (!tournament) return <p className="text-red-500">Tournament not found.</p>;

  const wrestlerEntry = tournament.tournamentWrestlers?.find(
    (tw) => tw.user?.id === user?.id
  );

  const matches = (tournament.matches || []).filter(
    (m) => m.competitor1Id === user?.id || m.competitor2Id === user?.id
  );

  return (
    <div className="p-4 space-y-6">
      <TournamentHeader Tournament={tournament} />

      <div className="border p-4 rounded bg-white dark:bg-zinc-800">
        <h3 className="text-lg font-semibold mb-2">🏋️ Weigh-In Status</h3>
        {wrestlerEntry ? (
          <div className="text-sm space-y-1">
            <p><strong>Status:</strong> {wrestlerEntry.checked_in ? '✅ Weighed In' : '❌ Not Weighed In'}</p>
            <p><strong>Weight:</strong> {wrestlerEntry.weight_at_weigh_in ? `${wrestlerEntry.weight_at_weigh_in} lbs` : '—'}</p>
            <p><strong>Division:</strong> {wrestlerEntry.division ?? '—'}</p>
            <p><strong>School:</strong> {wrestlerEntry.user?.school?.name ?? '—'}</p>
          </div>
        ) : (
          <p className="text-sm text-gray-500 italic">You are not registered in this tournament.</p>
        )}
      </div>

      <div>
        <h3 className="text-lg font-semibold mb-2">Your Matches</h3>
        <MatchList matches={matches} />
      </div>
    </div>
  );
}
