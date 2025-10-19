// File: web/src/app/dashboard/athlete/tournament/[id]/matches/page.tsx
'use client';

import React, { useEffect } from 'react';
import { useParams } from 'next/navigation';
//import Link from 'next/link';
import PageHeader from '@/components/layout/PageHeader';
import SectionWrapper from '@/components/layout/SectionWrapper';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import MatchList from '@/components/match/matchList';
import { useAuthStore } from '@/stores/useAuthStore';
import { useMatchStore } from '@/stores/useMatchStore';

export default function AthleteTournamentMatchesPage() {
  const { id } = useParams();
  const tournamentId = Number(id);
  const user = useAuthStore((s) => s.user);

  const { matches, fetchMatchesByTournamentId, loading } = useMatchStore((s) => ({
    matches: s.matches,
    fetchMatchesByTournamentId: s.fetchMatchesByTournamentId,
    loading: s.loading,
  }));

  useEffect(() => {
    if (tournamentId) {
      fetchMatchesByTournamentId(tournamentId);
    }
  }, [tournamentId, fetchMatchesByTournamentId]);

  // Only this athlete’s matches in this tournament
  const myMatches = matches.filter(
    (m) =>
      m.tournamentId === tournamentId &&
      (m.competitor1Id === user?.id || m.competitor2Id === user?.id)
  );

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="My Matches"
        subtitle="All your matches in this tournament"
        backHref={`/dashboard/athlete/tournament/${tournamentId}`}
      />

      {loading && (
        <div className="flex justify-center">
          <LoadingSpinner size="lg" />
        </div>
      )}

      {!loading && myMatches.length === 0 && (
        <p className="text-gray-500">You have no matches in this tournament.</p>
      )}

      {!loading && myMatches.length > 0 && (
        <SectionWrapper>
          <MatchList matches={myMatches} />
        </SectionWrapper>
      )}
    </div>
  );
}
