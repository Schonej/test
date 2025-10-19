'use client';

import React, { useEffect, useState } from 'react';
import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';
import TextInput from '@/components/ui/TextInput';
import { getTournaments } from '@/lib/api/tournament/tournaments';
import { useTournamentStore } from '@/stores/useTournamentStore';
import type { Tournament } from '@/types/Tournament';

const PAGE_SIZE = 8; // Show 8 per page, then load more

export default function PublicTournamentListPage() {
  const { tournamentList, setTournamentList } = useTournamentStore();
  const [search, setSearch] = useState('');
  const [filtered, setFiltered] = useState<Tournament[]>([]);
  const [showCount, setShowCount] = useState(PAGE_SIZE);

  // Fetch tournaments once
  useEffect(() => {
    async function fetchTournaments() {
      try {
        const data = await getTournaments();
        setTournamentList(data);
      } catch (err) {
        console.error('Error fetching tournaments:', err);
      }
    }
    if (tournamentList.length === 0) fetchTournaments();
  }, [tournamentList.length, setTournamentList]);

  // Filter logic
  useEffect(() => {
    const lower = search.toLowerCase();
    setFiltered(
      tournamentList.filter((t) =>
        t.name?.toLowerCase().includes(lower) ||
        t.city?.toLowerCase().includes(lower) ||
        t.state?.toLowerCase().includes(lower)
      )
    );
  }, [search, tournamentList]);

  // Sort by date descending
  const sorted = [...filtered].sort((a, b) =>
    new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  return (
    <PageWrapper className="bg-[#232837] min-h-screen pb-16">
      <SectionHeader title="Public Tournaments" className="border-b-2 border-white"/>

      <div className="flex justify-end items-center mb-8">
        <TextInput
          label="Search"
          value={search}
          onChange={setSearch}
          placeholder="Search by name, city, or state"
          className="max-w-xs placeholder:text-sm"
        />
      </div>

      <div className="overflow-x-auto rounded-2xl shadow-lg">
        <table className="w-full min-w-[700px] bg-[#232837] text-white">
          <thead>
            <tr className="border-b border-[#313743] text-lg">
              <th className="py-3 px-4 font-bold text-left">Title</th>
              <th className="py-3 px-4 font-bold text-left">Location</th>
              <th className="py-3 px-4 font-bold text-left">Date</th>
              <th className="py-3 px-4 font-bold text-left">Registration Status</th>
            </tr>
          </thead>
          <tbody>
            {sorted.slice(0, showCount).map((t) => (
              <tr key={t.id} className="border-b border-[#313743] hover:bg-blue-950 transition">
                <td className="py-3 px-4 font-semibold">
                  <a
                    href={`/tournament/${t.id}`}
                    className="underline hover:text-blue-400"
                  >
                    {t.name}
                  </a>
                </td>
                <td className="py-3 px-4">
                  {(t.city || '—') + (t.state ? `, ${t.state}` : '')}
                </td>
                <td className="py-3 px-4">
                  {t.date
                    ? new Date(t.date).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })
                    : 'Date TBD'}
                </td>
                <td className="py-3 px-4 capitalize">
                  {t.status?.toLowerCase() === 'active'
                    ? <span className="text-green-400 font-semibold">Open</span>
                    : t.status?.toLowerCase() === 'closed'
                      ? <span className="text-red-400 font-semibold">Closed</span>
                      : <span className="text-yellow-400 font-semibold">Upcoming</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {sorted.length > showCount && (
        <div className="mt-6 text-center">
          <button
            className="underline text-white hover:text-blue-400 font-medium"
            onClick={() => setShowCount((prev) => prev + PAGE_SIZE)}
          >
            Load More
          </button>
        </div>
      )}

      {sorted.length === 0 && (
        <p className="text-gray-400 italic text-center text-lg mt-12">
          No public tournaments found.
        </p>
      )}
    </PageWrapper>
  );
}
