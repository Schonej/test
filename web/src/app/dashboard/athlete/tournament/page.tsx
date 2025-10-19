// File: web/src/app/dashboard/athlete/tournament/page.tsx
'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/layout/PageHeader';
import SectionWrapper from '@/components/layout/SectionWrapper';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useAuthStore } from '@/stores/useAuthStore';
import { useTournamentStore } from '@/stores/useTournamentStore';

export default function AthleteTournamentsPage() {
  const user = useAuthStore((s) => s.user);
  const {
    tournamentList,
    fetchTournamentList,
    loading,
  } = useTournamentStore((s) => ({
    tournamentList: s.tournamentList,
    fetchTournamentList: s.fetchTournamentList,
    loading: s.loading,
  }));

  useEffect(() => {
    if (user) {
      fetchTournamentList(); // loads all tournaments (filter on backend to only those you’re in)
    }
  }, [user, fetchTournamentList]);

  return (
    <div className="p-6 space-y-6">
      <PageHeader title="Your Tournaments" />

      {loading && <LoadingSpinner size="lg" />}

      {!loading && tournamentList?.length === 0 && (
        <p className="text-gray-500">You’re not registered for any tournaments yet.</p>
      )}

      <SectionWrapper title="Registered Tournaments">
        <ul className="space-y-4">
          {tournamentList.map((t) => (
            <li key={t.id}>
              <Link
                href={`/dashboard/athlete/tournament/${t.id}`}
                className="block p-4 bg-white dark:bg-zinc-800 rounded shadow hover:shadow-md transition"
              >
                <h3 className="text-lg font-medium dark:text-white">
                  {t.name}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                    {t.start_date
                    ? new Date(t.start_date).toLocaleDateString()
                    : 'TBD'}{' '}
                    &mdash; {t.location_venue}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </SectionWrapper>
    </div>
  );
}
