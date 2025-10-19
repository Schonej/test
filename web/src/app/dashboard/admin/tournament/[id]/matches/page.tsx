// web/src/app/dashboard/admin/tournament/[id]/matches/page.tsx
'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';
import TournamentHeader from '@/components/tournament/TournamentHeader';
import MatchList from '@/components/match/matchList'; 
import MatchActions from '@/components/match/MatchActions';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import socket from '@/lib/utils/socket';

import {
  getTournamentById,
  getTournamentMatches,
  regenerateMatches,
  registerWrestlers,
} from '@/lib/api/tournament/tournaments';

import { deleteMatch as apiDeleteMatch } from '@/lib/api/matches';

import type { Match } from '@/types/Match';
import type { Tournament } from '@/types/Tournament';
import type { Wrestler } from '@/types/Wrestler';

export default function AdminTournamentMatchesPage() {
  const { id } = useParams<{ id: string }>();
  const tournamentId = Number(id);

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!tournamentId || Number.isNaN(tournamentId)) return;

    let mounted = true;

    async function fetchData() {
      try {
        const [tourney, matchList] = await Promise.all([
          getTournamentById(tournamentId),
          getTournamentMatches(tournamentId),
        ]);
        if (!mounted) return;
        setTournament(tourney);
        setMatches(matchList);
      } catch (err) {
        console.error('Error loading matches:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    fetchData();

    // Room join
    socket.emit('joinTournament', tournamentId);

    // Bulk events already handled
    const onRegenerated = (updated: Match[]) => setMatches(updated);
    const onDeleted = () => setMatches([]);
    const onWrestlerAdded = (newMatch: Match) => setMatches(prev => [...prev, newMatch]);

    // Live single-match updates (optional but useful)
    const upsert = (m: Match) =>
      setMatches(prev => {
        const idx = prev.findIndex(x => x.id === m.id);
        if (idx === -1) return prev;
        const next = prev.slice();
        next[idx] = m;
        return next;
      });

    const onMatchUpdate    = (m: Match) => upsert(m);
    const onMatchStarted   = (m: Match) => upsert(m);
    const onMatchCompleted = (m: Match) => upsert(m);
    const onMatchReset     = (m: Match) => upsert(m);

    socket.on('matchesRegenerated', onRegenerated);
    socket.on('matchesDeleted', onDeleted);
    socket.on('wrestlerAdded', onWrestlerAdded);

    socket.on('matchUpdate', onMatchUpdate);
    socket.on('matchStarted', onMatchStarted);
    socket.on('matchCompleted', onMatchCompleted);
    socket.on('matchReset', onMatchReset);

    return () => {
      mounted = false;
      socket.emit('leaveTournament', tournamentId);
      socket.off('matchesRegenerated', onRegenerated);
      socket.off('matchesDeleted', onDeleted);
      socket.off('wrestlerAdded', onWrestlerAdded);

      socket.off('matchUpdate', onMatchUpdate);
      socket.off('matchStarted', onMatchStarted);
      socket.off('matchCompleted', onMatchCompleted);
      socket.off('matchReset', onMatchReset);
    };
  }, [tournamentId]);

  // ——— Actions ———

  const handleRegenerate = async () => {
    try {
      await regenerateMatches(tournamentId);
      const refreshed = await getTournamentMatches(tournamentId);
      setMatches(refreshed);
    } catch (err) {
      console.error('Error regenerating matches, falling back to socket:', err);
      socket.emit('regenerateMatches', tournamentId); // ⬅️ pass number
    }
  };

  const handleDelete = async (_matchList: Match[]) => {
    try {
      const toDelete = matches.length ? matches : _matchList;
      await Promise.allSettled(toDelete.map(m => apiDeleteMatch(m.id)));
      setMatches([]);
      socket.emit('deleteMatches', tournamentId); // ⬅️ pass number
    } catch (err) {
      console.error('Error deleting matches, fallback to socket:', err);
      socket.emit('deleteMatches', tournamentId); // ⬅️ pass number
    }
  };

  const handleAddWrestler = async (_matchList: Match[], wrestler: Wrestler) => {
    try {
      await registerWrestlers(tournamentId, [wrestler.id]);
      const refreshed = await getTournamentMatches(tournamentId);
      setMatches(refreshed);
    } catch (err) {
      console.error('Error adding wrestler, fallback to socket:', err);
      socket.emit('addWrestler', { tournamentId, wrestler });
    }
  };

  const handleAddNewMatch = async (tid: number) => {
    try {
      // future REST endpoint goes here; for now rely on socket:
      socket.emit('addNewMatch', tid);
    } catch (err) {
      console.error('Error adding new match (socket path):', err);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!tournament) return <p className="text-red-500">Tournament not found.</p>;

  return (
    <PageWrapper>
      <SectionHeader title="📊 Match List" />
      <TournamentHeader Tournament={tournament} />

      <MatchActions
        matches={matches}
        tournamentId={tournamentId}
        onRegenerate={handleRegenerate}
        onDelete={handleDelete}
        onAddWrestler={handleAddWrestler}
        onAddNewMatch={handleAddNewMatch}
      />

      <MatchList
        matches={matches}
        className="mt-4"
      />
    </PageWrapper>
  );
}
