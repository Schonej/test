'use client';

import React, { useEffect, useState } from 'react';
import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';
import Card from '@/components/ui/Card';
import TextInput from '@/components/ui/TextInput';
import ActionButton from '@/components/ui/ActionButton';
import { Tournament } from '@/types/Tournament';
import { getCoachTournaments } from '@/lib/api/coach';

export default function CoachDashboardPage() {
  const [upcoming, setUpcoming] = useState<Tournament[]>([]);
  const [past, setPast] = useState<Tournament[]>([]);
  const [suggested, setSuggested] = useState<Tournament[]>([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchTournaments() {
      try {
        const data = await getCoachTournaments();
        setUpcoming(data.upcoming || []);
        setPast(data.past || []);
        setSuggested(data.suggested || []);
      } catch (err) {
        console.error('Error loading coach tournaments:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchTournaments();
  }, []);

  function renderTournamentSection(title: string, tournaments: Tournament[]) {
    const filtered = tournaments.filter((t) =>
      t.name.toLowerCase().includes(filter.toLowerCase())
    );

    return (
      <div className="mt-6">
        <h2 className="text-xl font-semibold mb-2">{title}</h2>
        {filtered.length === 0 ? (
          <p className="text-gray-500 italic">No tournaments found.</p>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((tournament) => (
              <Card key={tournament.id} title={tournament.name}>
                <p className="text-sm text-gray-600">
                  {tournament.city || '—'}, {tournament.state || ''}
                </p>
                <div className="mt-3 flex gap-2">
                  <ActionButton
                    label="View"
                    href={`/dashboard/coach/tournament/${tournament.id}`}
                    primary
                  />
                  <ActionButton
                    label="Register Wrestlers"
                    href={`/dashboard/coach/tournament/${tournament.id}/register`}
                  />
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <PageWrapper>
      <SectionHeader title="🏆 Coach Dashboard" />

      <TextInput
        label="Search All Tournaments"
        value={filter}
        onChange={setFilter}
        placeholder="e.g. Midwest Youth Open"
        className="max-w-md"
      />

      {loading ? (
        <p className="mt-4">Loading tournaments...</p>
      ) : (
        <>
          {renderTournamentSection('📅 Upcoming Tournaments', upcoming)}
          {renderTournamentSection('💡 Suggested Tournaments', suggested)}
          {renderTournamentSection('🕓 Past Tournaments', past)}
        </>
      )}
    </PageWrapper>
  );
}
