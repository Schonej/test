// web/src/app/dashboard/coach/tournaments/[id]/page.tsx
'use client';

import { useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';

import { useAuthStore } from '@/stores/useAuthStore';
import { useTournamentStore } from '@/stores/useTournamentStore';
import { useMatchStore } from '@/stores/useMatchStore';

import TournamentHeader from '@/components/tournament/TournamentHeader';
import CoachTournamentRoster from '@/components/tournament/CoachTournamentRoster';
import MatchList from '@/components/match/matchList';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Card from '@/components/ui/Card';

export default function CoachTournamentDashboardPage() {
  const { id } = useParams();
  const tournamentId = Number(id);

  const user = useAuthStore((s) => s.user);
  const coachTeamId = user?.team?.id ?? null;

  const {
    tournament,
    fetchTournamentById,
    loading: loadingTournament,
  } = useTournamentStore();

  const {
    matches,
    setMatches,
    clearMatches,
  } = useMatchStore();

  const fetchData = useCallback(async () => {
    await fetchTournamentById(tournamentId);

    // Matches not already cached in store — fetch manually
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/tournaments/${tournamentId}/matches`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      const data = await res.json();
      setMatches(data);
    } catch (err) {
      console.error('Failed to load matches:', err);
    }
  }, [fetchTournamentById, setMatches, tournamentId]);

  useEffect(() => {
    if (tournamentId) {
      clearMatches();
      fetchData();
    }
  }, [clearMatches, fetchData, tournamentId]);

  if (loadingTournament || !tournament) return <LoadingSpinner />;

  // Coach's team wrestlers only
  const teamWrestlers = tournament.tournamentWrestlers?.filter(
    (tw) => tw.team_id === coachTeamId
  ) ?? [];

  const wrestlerIds = new Set(teamWrestlers.map((w) => w.id));
  const teamMatches = matches.filter(
    (match) =>
      wrestlerIds.has(match.competitor1Id) ||
      wrestlerIds.has(match.competitor2Id)
  );

  return (
    <div className="space-y-6 p-4">
      <TournamentHeader Tournament={tournament} />

      <Card title={`👥 ${user?.full_name || 'Coach'}'s Roster`}>
        <CoachTournamentRoster wrestlers={teamWrestlers} coachName={user?.full_name || 'Coach'} />
      </Card>

      <Card title="📋 Team Matches">
        <MatchList matches={teamMatches} />
      </Card>
    </div>
  );
}
