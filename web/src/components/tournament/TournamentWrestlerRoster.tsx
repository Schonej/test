// web/src/components/tournament/TournamentWrestlerRoster.tsx
'use client';

import React, { useMemo, useState, useEffect } from 'react';
import Card from '@/components/ui/Card';
import WeighInActions from '../weighin/weignInActions';
import Link from 'next/link';
import TextInput from '@/components/ui/TextInput';
import SelectInput from '@/components/ui/SelectInput';
import { Wrestler } from '@/types';
import { useTournamentStore } from '@/stores';

interface TournamentWrestlerRosterProps {
  wrestlers: Wrestler[];
  onRemove?: (id: number) => void;
  onWeighIn?: (id: number) => void;
}

export default function TournamentWrestlerRoster({
  wrestlers,
  onRemove,
  onWeighIn,
}: TournamentWrestlerRosterProps) {
  const [search, setSearch] = useState('');
  const [divisionFilter, setDivisionFilter] = useState('All');
  const [weightFilter, setWeightFilter] = useState('All');
  const { tournament } = useTournamentStore();

  useEffect(() => {
    console.log('✅ Tournament Store Check:', tournament);
    if (!tournament) {
      console.warn('⚠️ Tournament is undefined in store. This may break routing.');
    }
  }, [tournament]);

  const filtered = useMemo(() => {
    return wrestlers.filter((tw) => {
      const name = (
        tw?.user?.full_name ||
        `${tw.user?.first_name ?? ''} ${tw.user?.last_name ?? ''}`
      ).toLowerCase();
      const matchesSearch = name.includes(search.toLowerCase());
      const matchesDivision =
        divisionFilter === 'All' || tw.division === divisionFilter;
      const matchesWeight =
        weightFilter === 'All' || tw.weight_class === weightFilter;
      return matchesSearch && matchesDivision && matchesWeight;
    });
  }, [search, divisionFilter, weightFilter, wrestlers]);

  const divisions = Array.from(
    new Set(wrestlers.map((w) => w.division).filter(Boolean))
  ) as string[];
  const weights = Array.from(
    new Set(wrestlers.map((w) => w?.user?.weight_class).filter(Boolean))
  ) as string[];

  if (!tournament) {
    return (
      <Card title="Tournament Wrestler Roster">
        <p className="text-red-500">Tournament data not available. Please reload the page or navigate from a tournament context.</p>
      </Card>
    );
  }

  return (
    <Card title="📋 Tournament Wrestler Roster" className="overflow-x-auto">
      <div className="flex flex-wrap items-center gap-4 mb-4">
        <TextInput
          label="Search"
          value={search}
          onChange={setSearch}
          placeholder="Search by name"
          className="max-w-xs"
        />
        <SelectInput
          label="Division"
          value={divisionFilter}
          onChange={setDivisionFilter}
          options={[
            { label: 'All', value: 'All' },
            ...divisions.map((d) => ({ label: d, value: d })),
          ]}
        />
        <SelectInput
          label="Weight Class"
          value={weightFilter}
          onChange={setWeightFilter}
          options={[
            { label: 'All', value: 'All' },
            ...weights.map((w) => ({ label: w, value: w })),
          ]}
        />
      </div>

      <table className="min-w-full text-sm border">
        <thead className="bg-gray-100 dark:bg-zinc-700">
          <tr>
            <th className="p-2 text-left">Name</th>
            <th className="p-2 text-left">Weight Class</th>
            <th className="p-2 text-left">Division</th>
            <th className="p-2 text-left">School/Club</th>
            <th className="p-2 text-left">Weighed In</th>
            {(onRemove || onWeighIn) && (
              <th className="p-2 text-left">Actions</th>
            )}
          </tr>
        </thead>
        <tbody>
          {filtered.length === 0 ? (
            <tr>
              <td colSpan={6} className="p-4 text-center text-gray-500">
                No wrestlers match the current filters.
              </td>
            </tr>
          ) : (
            filtered.map((tw) => {
              const fullName =
                tw.user?.full_name ||
                `${tw.user?.first_name ?? ''} ${tw.user?.last_name ?? ''}`.trim();
              const schoolOrTeam =
                [tw?.user?.school?.name, tw?.user?.team?.name]
                  .filter(Boolean)
                  .join(' / ') || '—';
              const weighedIn = tw?.has_weighed_in
                ? `✅ ${tw.weight_at_weigh_in ?? ''} lbs`
                : '❌ No';

              return (
                <tr key={tw.id} className="border-t">
                  <td className="p-2">
                    {fullName ? (
                      <Link
                        href={`/tournament/${tournament.id}/wrestler/${tw.id}`}
                        className="text-blue-400 hover:underline"
                      >
                        {fullName}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="p-2">{tw?.user?.weight_class || '—'}</td>
                  <td className="p-2">{tw.division || '—'}</td>
                  <td className="p-2">{schoolOrTeam}</td>
                  <td className="p-2">{weighedIn}</td>
                  {(onWeighIn || onRemove) && (
                    <td className="p-2">
                      <WeighInActions
                        wrestlerId={tw.id}
                        onWeighIn={onWeighIn}
                        onRemove={onRemove}
                        loadingId={tw.id}
                      />
                    </td>
                  )}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </Card>
  );
}
