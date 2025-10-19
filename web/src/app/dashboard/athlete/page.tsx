// File: web/src/app/dashboard/athlete/page.tsx
'use client';

import React, { useEffect } from 'react';
import SectionWrapper from '@/components/layout/SectionWrapper';
import PageHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Card from '@/components/ui/Card';
import MatchList from '@/components/match/matchList';

import { useAuthStore } from '@/stores/useAuthStore';
import { useWrestlerStore } from '@/stores/useWrestlerStore';
import { useTournamentStore } from '@/stores/useTournamentStore';
import { useMatchStore } from '@/stores/useMatchStore';

import { getTournamentMatches } from '@/lib/api/tournament/tournaments';

export default function AthleteDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const wrestler = useWrestlerStore((s) => s.wrestler);
  const fetchWrestlerByUserId = useWrestlerStore((s) => s.fetchWrestlerByUserId);

  const { tournamentList, fetchTournamentList, loading: loadingTournaments } =
    useTournamentStore();
  const {
    matches,
    setMatches,
    clearMatches,
    loading: loadingMatches,
  } = useMatchStore();

  const loadingWrestler = useWrestlerStore((s) => s.loading);

  // Load wrestler profile and tournaments
  useEffect(() => {
    if (user?.id) {
      fetchWrestlerByUserId(user.id);
      fetchTournamentList();
    }
  }, [user?.id, fetchWrestlerByUserId, fetchTournamentList]);

  // For each tournament, fetch and collect this athlete’s matches
  useEffect(() => {
    async function fetchMatches() {
      if (!user?.id) return;
      clearMatches();
      const combined: typeof matches = [];

      for (const t of tournamentList) {
        if (!t.id) continue;
        try {
          const all = await getTournamentMatches(t.id);
          combined.push(
            ...all.filter(
              (m) => m.competitor1Id === user.id || m.competitor2Id === user.id
            )
          );
        } catch (err) {
          console.error(`Failed to fetch matches for tournament ${t.id}:`, err);
        }
      }

      setMatches(combined);
    }

    if (tournamentList.length > 0) {
      fetchMatches();
    }
  }, [tournamentList, user?.id, clearMatches, setMatches]);

  // Show spinner until all data is in
  if (
    !user ||
    loadingWrestler ||
    loadingTournaments ||
    loadingMatches ||
    !wrestler
  ) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <>
      <PageHeader title="🤼 Athlete Dashboard" />

      <SectionWrapper title="👤 Athlete Overview">
        <div className="space-y-1 text-sm">
          <p>
            <strong>Name:</strong> {user.full_name ?? '—'}
          </p>
          <p>
            <strong>Weight Class:</strong> {wrestler.weight_class ?? '—'}
          </p>
          <p>
            <strong>Division:</strong> {wrestler.division ?? '—'}
          </p>
          <p>
            <strong>School:</strong> {wrestler.school?.name ?? '—'}
          </p>
          <p>
            <strong>Team:</strong> {wrestler.team?.name ?? '—'}
          </p>
          <p>
            <strong>Record:</strong>{' '}
            {`${wrestler.win_count ?? 0} - ${wrestler.loss_count ?? 0}`}
          </p>
        </div>
      </SectionWrapper>

      <SectionWrapper title="📅 My Tournaments">
        {tournamentList.length === 0 ? (
          <p className="text-gray-500 italic">
            No upcoming tournaments found.
          </p>
        ) : (
          <ul className="space-y-3">
            {tournamentList.map((t) => (
              <li key={t.id}>
                <Card
                  hrefToPage={`/dashboard/athlete/tournament/${t.id}`}
                  className="p-3 rounded border cursor-pointer hover:shadow transition"
                >
                  <p className="font-semibold dark:text-white">{t.name}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {t.start_date
                      ? new Date(t.start_date).toLocaleDateString()
                      : 'TBD'}
                  </p>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </SectionWrapper>

      <SectionWrapper title="💥 My Matches">
        {matches.length === 0 ? (
          <p className="text-gray-500 italic">No matches scheduled.</p>
        ) : (
          <MatchList matches={matches} />
        )}
      </SectionWrapper>
    </>
  );
}
