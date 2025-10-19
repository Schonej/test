// File: web/src/app/dashboard/admin/tournament/[id]/page.tsx
'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';

import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import ActionButton from '@/components/ui/ActionButton';

import TournamentHeader from '@/components/tournament/TournamentHeader';
import TournamentWrestlerRoster from '@/components/tournament/TournamentWrestlerRoster';
import MatchList from '@/components/match/matchList'; // ✅ lower-case path
import LoadingSpinner from '@/components/ui/LoadingSpinner';

import type { Tournament } from '@/types/Tournament';
import type { Match } from '@/types/Match';
import type { Wrestler } from '@/types/Wrestler';
import type { User } from '@/types/User';

import { getTournamentById, regenerateMatches } from '@/lib/api/tournament/tournaments';

// Optional join-table shape the backend may return
type TournamentWrestlerServer = {
  user: User;
  weight_class?: string | null;
  division?: string | null;
  checked_in?: boolean | null;
  seedNumber?: number | null;
};

function isWrestler(x: unknown): x is Wrestler {
  return typeof x === 'object' && x !== null && 'first_name' in x && 'last_name' in x;
}

function normalizeTournamentWrestlers(
  list: Array<Wrestler | TournamentWrestlerServer>,
  tournamentMatches: Match[]
): Wrestler[] {
  return list.map((item) => {
    if (isWrestler(item)) return { ...item, matches: item.matches ?? tournamentMatches };
    const u = item.user;
    return {
      id: u.id,
      first_name: u.first_name,
      last_name: u.last_name,
      full_name: u.full_name,
      sex: u.sex,
      profile_picture_url: u.profile_picture_url,
      weight_class: item.weight_class ?? u.weight_class,
      division: item.division ?? u.division,
      state_rank: u.state_rank,
      win_count: u.win_count,
      loss_count: u.loss_count,
      checked_in: item.checked_in ?? undefined,
      has_weighed_in: u.has_weighed_in,
      weight_at_weigh_in: u.weight_at_weigh_in,
      is_test: u.is_test,
      team_id: u.team?.id,
      tournament_id: undefined,
      user: u,
      team: u.team,
      school: u.school,
      tournaments: undefined,
      tournamentRegistration: undefined,
      matches: tournamentMatches,
      weighInRecords: undefined,
      seedNumber: item.seedNumber ?? undefined,
      created_at: undefined,
      updated_at: undefined,
      notifications: undefined,
      roles: u.roles,
    };
  });
}

export default function AdminTournamentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const tournamentId = Number(id);

  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState(true);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchTournament = useCallback(async () => {
    if (!tournamentId || Number.isNaN(tournamentId)) return;
    setLoading(true);
    setErrMsg(null);
    try {
      const data = await getTournamentById(tournamentId);
      setTournament(data);
    } catch (err) {
      console.error('Error fetching tournament:', err);
      setErrMsg('Failed to load tournament.');
      setTournament(null);
    } finally {
      setLoading(false);
    }
  }, [tournamentId]);

  useEffect(() => {
    void fetchTournament();
  }, [fetchTournament]);

  const wrestlers: Wrestler[] = useMemo(() => {
    if (!tournament) return [];
    const source = tournament.tournamentWrestlers as Array<Wrestler | TournamentWrestlerServer>;
    const tMatches = (tournament.matches ?? []) as Match[];
    return normalizeTournamentWrestlers(source, tMatches);
  }, [tournament]);

  const matchCount = (tournament?.matches?.length ?? 0) as number;
  const wrestlerCount = wrestlers.length;

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchTournament();
    } finally {
      setRefreshing(false);
    }
  };

  const onRegenerate = async () => {
    if (!tournamentId || Number.isNaN(tournamentId)) return;
    setRegenerating(true);
    try {
      await regenerateMatches(tournamentId);
      await fetchTournament();
    } catch (err) {
      console.error('Failed to regenerate matches:', err);
    } finally {
      setRegenerating(false);
    }
  };

  const onRemove = (wid: number) => {
    console.log(`Remove wrestler ${wid}`);
  };
  const onWeighIn = (wid: number) => {
    console.log(`Weigh-in for wrestler ${wid}`);
  };

  if (loading) return <LoadingSpinner />;
  if (errMsg) return <p className="p-4 text-red-600">{errMsg}</p>;
  if (!tournament) return <p className="p-4 text-red-600">Tournament not found.</p>;

  return (
    <PageWrapper>
      <SectionHeader title="📋 Tournament Details" />
      <TournamentHeader Tournament={tournament} />

      {/* Admin Actions (links to all tournament admin pages) */}
      <Card className="mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton href={`/dashboard/admin/tournament/${tournamentId}/matches`} label="Matches" />
          <ActionButton href={`/dashboard/admin/tournament/${tournamentId}/brackets`} label="Brackets" />
          <ActionButton href={`/dashboard/admin/tournament/${tournamentId}/checkin`} label="Check-In & Seeding" />
          <ActionButton href={`/dashboard/admin/tournament/${tournamentId}/register`} label="Register Wrestlers" />
          <ActionButton href={`/dashboard/admin/tournament/${tournamentId}/edit`} label="Edit Tournament" />
          <ActionButton href={`/dashboard/admin/tournament/${tournamentId}/weightIn`} label="Weigh-In Review" />
          <ActionButton href={`/dashboard/admin/tournament/${tournamentId}/notifications`} label="Notifications" />
          <div className="ml-auto flex gap-2">
            <Button variant="outline" onClick={onRefresh} disabled={refreshing || regenerating}>
              {refreshing ? 'Refreshing…' : 'Refresh'}
            </Button>
            <Button variant="danger" onClick={onRegenerate} disabled={regenerating}>
              {regenerating ? 'Regenerating…' : 'Regenerate Matches'}
            </Button>
          </div>
        </div>
      </Card>

      {/* Quick Stats */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card title="Wrestlers">
          <div className="px-4 pb-4 text-2xl font-semibold">{wrestlerCount}</div>
        </Card>
        <Card title="Matches">
          <div className="px-4 pb-4 text-2xl font-semibold">{matchCount}</div>
        </Card>
      </div>

      {/* Roster */}
      <TournamentWrestlerRoster wrestlers={wrestlers} onRemove={onRemove} onWeighIn={onWeighIn} />

      {/* Matches */}
      <Card title="Matches" className="mt-4">
        {matchCount === 0 ? (
          <div className="p-4 text-sm text-zinc-500">
            No matches yet. Use “Regenerate Matches” or go to the Matches tab.
          </div>
        ) : (
          <MatchList matches={(tournament.matches ?? []) as Match[]} />
        )}
      </Card>
    </PageWrapper>
  );
}
