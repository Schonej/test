// File: web/src/app/dashboard/admin/tournament/[id]/matches/[matchId]/page.tsx
'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import SectionWrapper from '@/components/layout/SectionWrapper';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import MatchCard from '@/components/match/MatchCard';
import MatchTimer from '@/components/match/MatchTimer';
import MatchActions from '@/components/match/MatchActions';
import type { Match } from '@/types/Match';
import { useSession } from '@/lib/hooks/useSession';
import socket from '@/lib/utils/socket';

import {
  getMatchById,
  updateMatchStartTime,
  completeMatch as apiCompleteMatch,
  scoreMatch as apiScoreMatch,
  updateMatch as apiUpdateMatch,
} from '@/lib/api/matches';
import { getTournamentMatches } from '@/lib/api/tournament/tournaments';

type TabKey = 'active' | 'next' | 'ondeck';

export default function AdminMatchDetailPage() {
  const { id, matchId } = useParams<{ id: string; matchId: string }>();
  const tournamentId = Number(id);
  const mid = Number(matchId);
  const router = useRouter();

  const { role, user } = useSession();

  const [match, setMatch] = useState<Match | null>(null);
  const [matMatches, setMatMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKey>('active');

  // ── helpers ────────────────────────────────────────────────────────────────
  const sortForQueue = (a: Match, b: Match) => {
    const at = a.scheduled_at ? new Date(a.scheduled_at).getTime() : 0;
    const bt = b.scheduled_at ? new Date(b.scheduled_at).getTime() : 0;
    if (at !== bt) return at - bt;
    const ar = a.round ?? 0;
    const br = b.round ?? 0;
    if (ar !== br) return ar - br;
    return a.id - b.id;
  };

  const computeQueue = useMemo(() => {
    if (!match || matMatches.length === 0) {
      return {
        active: null as Match | null,
        next: null as Match | null,
        onDeck: null as Match | null,
      };
    }
    const sorted = [...matMatches].sort(sortForQueue);
    const idx = sorted.findIndex((m) => m.id === match.id);
    return {
      active: match,
      next: idx >= 0 ? sorted[idx + 1] ?? null : null,
      onDeck: idx >= 0 ? sorted[idx + 2] ?? null : null,
    };
  }, [match, matMatches]);

  const canManage =
    ['Admin', 'Staff', 'Volunteer', 'SuperAdmin', 'Referee'].includes(role || '');
  // Placeholder for future ref assignment logic
  const isReferee = role === 'Referee' && !!user?.id;

  // ── data loading ───────────────────────────────────────────────────────────
  const refetch = useCallback(async () => {
    try {
      const current = await getMatchById(mid);
      setMatch(current);
      setError(null);

      // Load all matches to build the mat queue
      const all = await getTournamentMatches(tournamentId);
      const queue = all.filter((m) => m.matNumber === current.matNumber);
      setMatMatches(queue);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load match/mat queue.';
      setError(msg);
      setMatch(null);
      setMatMatches([]);
    } finally {
      setLoading(false);
    }
  }, [mid, tournamentId]);

  useEffect(() => {
    setLoading(true);
    refetch();
  }, [refetch]);

  // ── socket wiring ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!tournamentId || Number.isNaN(tournamentId) || Number.isNaN(mid)) return;

    socket.emit('joinTournament', tournamentId);
    socket.emit('joinMatch', mid);

    const onMatchUpdate = (updated: Match) => {
      if (updated.id === mid) setMatch(updated);
    };
    const onMatchStarted = (updated: Match) => {
      if (updated.id === mid) setMatch(updated);
    };
    const onMatchCompleted = (updated: Match) => {
      if (updated.id === mid) setMatch(updated);
    };
    const onMatchReset = (updated: Match) => {
      if (updated.id === mid) setMatch(updated);
    };
    const onMatchesRegenerated = (updatedList: Match[]) => {
      if (!match) return;
      // Keep only matches on the same mat as the current match
      const sameMat = updatedList.filter(m => m.matNumber === match.matNumber);
      setMatMatches(sameMat);
    
      // If our current match is in the payload, update it in-place
      const maybeUpdated = updatedList.find(m => m.id === match.id);
      if (maybeUpdated) setMatch(maybeUpdated);
    };

    socket.on('matchUpdate', onMatchUpdate);
    socket.on('matchStarted', onMatchStarted);
    socket.on('matchCompleted', onMatchCompleted);
    socket.on('matchReset', onMatchReset);
    socket.on('matchesRegenerated', onMatchesRegenerated);

    return () => {
      socket.emit('leaveTournament', tournamentId);
      socket.emit('leaveMatch', mid);
      socket.off('matchUpdate', onMatchUpdate);
      socket.off('matchStarted', onMatchStarted);
      socket.off('matchCompleted', onMatchCompleted);
      socket.off('matchReset', onMatchReset);
      socket.off('matchesRegenerated', onMatchesRegenerated);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tournamentId, mid]);

  // ── navigation between tabs/matches ─────────────────────────────────────────
  const goToMatch = (m: Match | null) => {
    if (!m) return;
    router.push(`/dashboard/admin/tournament/${tournamentId}/matches/${m.id}`);
  };

  // ── actions for MatchActions/Timer ─────────────────────────────────────────
  const handleStart = async (idToStart: number) => {
    await updateMatchStartTime(idToStart, new Date().toISOString());
    await refetch();
  };

  const handleComplete = async (idToComplete: number) => {
    await apiCompleteMatch(idToComplete);
    await refetch();
  };

  const handleReset = async (idToReset: number) => {
    await apiUpdateMatch(idToReset, {
      scoreCompetitor1: 0,
      scoreCompetitor2: 0,
      status: 'scheduled',
      is_completed: false,
    });
    await refetch();
  };

  const handleScoreUpdate = async (idToScore: number, red: number, green: number) => {
    await apiScoreMatch(idToScore, { redPoints: red, greenPoints: green });
    await refetch();
  };

  // ── render ─────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <SectionWrapper title="Loading match…">
        <LoadingSpinner />
      </SectionWrapper>
    );
  }

  if (error) {
    return (
      <SectionWrapper title="Error">
        <p className="p-4 text-red-600">{error}</p>
      </SectionWrapper>
    );
  }

  if (!match) {
    return (
      <SectionWrapper title="Match not found">
        <p className="p-4 text-red-600">Match not found.</p>
      </SectionWrapper>
    );
  }

  const { active, next, onDeck } = computeQueue;

  return (
    <SectionWrapper title={`Scorekeeper – Mat ${match.matNumber}`}>
      {/* Tabs */}
      <div className="mb-3 flex overflow-hidden rounded-md border bg-gray-100 dark:border-zinc-700 dark:bg-zinc-800">
        {(['active', 'next', 'ondeck'] as TabKey[]).map((k) => {
          const isActive = tab === k;
          const label = k === 'active' ? 'Active Match' : k === 'next' ? 'Next Match' : 'On Deck';
          const disabled = (k === 'next' && !next) || (k === 'ondeck' && !onDeck);
          return (
            <button
              key={k}
              className={`px-4 py-2 text-sm font-medium ${
                isActive ? 'bg-white text-blue-600 dark:bg-zinc-900' : 'text-gray-600 dark:text-gray-300'
              } ${disabled ? 'opacity-50' : ''}`}
              onClick={() => {
                setTab(k);
                if (k === 'active') goToMatch(active);
                if (k === 'next') goToMatch(next);
                if (k === 'ondeck') goToMatch(onDeck);
              }}
              disabled={disabled}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Timer header (UI-only timer; start/complete/reset via MatchActions below) */}
      {(canManage || isReferee) && (
        <div className="mb-4 flex items-center justify-between rounded-lg border p-3 dark:border-zinc-700">
          <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">Match Timer</div>
          <div className="flex items-center gap-4">
            <button
              className="rounded bg-gray-200 px-3 py-1 text-sm dark:bg-zinc-700"
              onClick={() => handleReset(match.id)}
            >
              RESET (DB)
            </button>
            <MatchTimer
              // purely visual; DB is updated through MatchActions controls
              duration={match.durationSeconds ?? 180}
              onTimeChange={() => {}}
              onComplete={() => handleComplete(match.id)}
            />
          </div>
        </div>
      )}

      {/* Wrestlers + scoring */}
      <div className="grid gap-4">
        <MatchCard match={match} />
        {(canManage || isReferee) && (
          <MatchActions
            match={match}
            tournamentId={tournamentId}
            onStart={handleStart}
            onComplete={handleComplete}
            onReset={handleReset}
            onScoreUpdate={handleScoreUpdate}
          />
        )}
      </div>

      {/* Queue preview */}
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-lg border p-3 dark:border-zinc-700">
          <div className="mb-2 text-sm font-semibold">Next Match</div>
          {next ? (
            <button
              className="block w-full rounded border px-3 py-2 text-left hover:bg-gray-50 dark:hover:bg-zinc-800"
              onClick={() => goToMatch(next)}
            >
              #{next.id} — {next.competitor1?.full_name ?? 'TBD'} vs {next.competitor2?.full_name ?? 'TBD'}
            </button>
          ) : (
            <div className="text-sm text-gray-500">No next match on this mat.</div>
          )}
        </div>
        <div className="rounded-lg border p-3 dark:border-zinc-700">
          <div className="mb-2 text-sm font-semibold">On Deck</div>
          {onDeck ? (
            <button
              className="block w-full rounded border px-3 py-2 text-left hover:bg-gray-50 dark:hover:bg-zinc-800"
              onClick={() => goToMatch(onDeck)}
            >
              #{onDeck.id} — {onDeck.competitor1?.full_name ?? 'TBD'} vs {onDeck.competitor2?.full_name ?? 'TBD'}
            </button>
          ) : (
            <div className="text-sm text-gray-500">No on-deck match on this mat.</div>
          )}
        </div>
      </div>
    </SectionWrapper>
  );
}
