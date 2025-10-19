// File: web/src/app/tournament/[id]/matches/page.tsx

'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import SectionWrapper from '@/components/layout/SectionWrapper';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import PublicBracketPreview from '@/components/match/PublicBracketPreview';
import MatchPreviewCard from '@/components/match/MatchPreviewCard';
import type { Match } from '@/types/Match';

export default function PublicTournamentMatchesPage() {
  const { id } = useParams<{ id: string }>();
  const tournamentId = Number(id);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function fetchMatches() {
      try {
        const res = await fetch(`/api/tournaments/${tournamentId}/matches`);
        const data: Match[] = await res.json();
        setMatches(data);
      } catch (err) {
        console.error('Error loading public matches:', err);
      } finally {
        setLoading(false);
      }
    }
    if (!isNaN(tournamentId)) fetchMatches();
  }, [tournamentId]);

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <SectionWrapper title="Tournament Bracket & Matches">
      {/* Bracket visualization */}
      <PublicBracketPreview matches={matches} />

      {/* Match previews as static cards */}
      {matches.length > 0 ? (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {matches.map((match) => (
            <MatchPreviewCard
              key={match.id}
              match={match}
              className="block"
            />
          ))}
        </div>
      ) : (
        <p className="mt-6 text-gray-500 italic">No matches scheduled yet.</p>
      )}
    </SectionWrapper>
  );
}
