'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import PageWrapper from '@/components/layout/SectionWrapper';
import TournamentHeader from '@/components/tournament/TournamentHeader';
import TournamentWrestlerRoster from '@/components/tournament/TournamentWrestlerRoster';
import MatchList from '@/components/match/matchList';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import BracketLiveView from '@/components/bracket/BracketLiveView';
import { getTournamentByIdPublic } from '@/lib/api/tournament/tournaments';
import type { Tournament } from '@/types/Tournament';
import { useTournamentStore } from '@/stores';

export default function TournamentDetailPage() {
  const { id } = useParams();
  const [tournament, setTournament] = useState<Tournament | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const { setTournament: setTournamentInStore } = useTournamentStore();

  useEffect(() => {
    async function fetchTournament() {
      try {
        const data = await getTournamentByIdPublic(Number(id));
        const patched: Tournament = {
          ...data,
          tournamentWrestlers: data.tournamentWrestlers ?? [],
          matches: data.matches ?? []
        };
        setTournament(patched);
        setTournamentInStore(patched);
      } catch (err) {
        console.error('Error fetching tournament:', err);
      } finally {
        setLoading(false);
      }
    }
    if (id) fetchTournament();
  }, [id, setTournamentInStore]);

  const { matches = [], tournamentWrestlers = [] } = tournament ?? {};

  const filteredMatches = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return matches;
    return matches.filter((match) => {
      const red = tournamentWrestlers.find(w => w.id === match.competitor1Id);
      const green = tournamentWrestlers.find(w => w.id === match.competitor2Id);
      const redName = red?.user?.full_name || '';
      const greenName = green?.user?.full_name || '';
      const school = typeof red?.user?.school === 'string' ? red.user.school : '';
      const team = typeof red?.user?.team === 'string' ? red.user.team : '';
      return (
        redName.toLowerCase().includes(term) ||
        greenName.toLowerCase().includes(term) ||
        school.toLowerCase().includes(term) ||
        team.toLowerCase().includes(term)
      );
    });
  }, [matches, tournamentWrestlers, searchTerm]);

  if (loading) return <LoadingSpinner />;
  if (!tournament) return <p className="text-error-red text-lg font-bold">Tournament not found.</p>;

  return (
    <PageWrapper className="bg-[#111927] text-white min-h-screen">
      {/* Tournament header block */}
      <TournamentHeader Tournament={tournament} />

      <div className="space-y-10 pt-2">
        {/* Brackets */}
        <section className="rounded-xl bg-[#1E348A]/10 border border-[#374151] p-6 shadow-sm">
          <h2 className="font-rajdhani font-bold tracking-wide text-2xl mb-4 text-[#1E348A]">
            Brackets
          </h2>
          {matches.length ? (
            <BracketLiveView matches={matches}  />
          ) : (
            <p className="text-base text-subtext-gray italic">Brackets not yet generated.</p>
          )}
        </section>

        {/* Wrestler roster (names only, no bios/links) */}
        <section className="rounded-xl bg-[#1E348A]/5 border border-[#374151] p-6">
          <h2 className="font-rajdhani font-bold tracking-wide text-2xl mb-4 text-[#1E348A]">
            Wrestler Roster
          </h2>
          <TournamentWrestlerRoster wrestlers={tournamentWrestlers}  />
        </section>

        {/* Matches */}
        <section className="rounded-xl bg-[#1E348A]/5 border border-[#374151] p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4 gap-3">
            <h2 className="font-rajdhani font-bold tracking-wide text-2xl text-[#1E348A]">
              Matches
            </h2>
            <input
              type="text"
              placeholder="Search matches by name or school"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-xs px-3 py-2 rounded border border-[#D1D5DB] text-base bg-white text-[#111927] placeholder:text-[#6B7280] focus:border-[#3882F6] focus:ring-2 focus:ring-[#3882F6] outline-none transition"
            />
          </div>
          <div className="max-h-[420px] overflow-y-auto rounded border border-[#374151] bg-[#DBEAFE]/10">
            <MatchList matches={filteredMatches} />
          </div>
        </section>
      </div>
    </PageWrapper>
  );
}
