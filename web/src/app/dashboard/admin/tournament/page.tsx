'use client';

import React, { useEffect, useMemo, useState } from 'react';
import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';
import Card from '@/components/ui/Card';
import TextInput from '@/components/ui/TextInput';
import ActionButton from '@/components/ui/ActionButton';
import type { Tournament } from '@/types/Tournament';
import { useTournamentStore } from '@/stores/useTournamentStore';

export default function TournamentListPage() {
  const { tournamentList, fetchTournamentList, loading } = useTournamentStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | string>('ALL');

  useEffect(() => {
    void fetchTournamentList();
  }, [fetchTournamentList]);

  // derive unique status options from whatever the backend returns
  const allStatuses = useMemo(() => {
    const s = new Set<string>();
    for (const t of tournamentList) {
      const val = (t.status ?? '').toString().trim();
      if (val) s.add(val);
    }
    return Array.from(s.values()).sort();
  }, [tournamentList]);

  const filtered: Tournament[] = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tournamentList.filter((t) => {
      const matchesText = q
        ? (t.name ?? '').toLowerCase().includes(q) ||
          (t.city ?? '').toLowerCase().includes(q) ||
          (t.state ?? '').toLowerCase().includes(q)
        : true;

      const matchesStatus =
        statusFilter === 'ALL' ? true : (t.status ?? '').toString() === statusFilter;

      return matchesText && matchesStatus;
    });
  }, [tournamentList, search, statusFilter]);

  return (
    <PageWrapper>
      <SectionHeader title="🏆 Tournament List" />

      <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        <TextInput
          label="Search"
          value={search}
          onChange={setSearch}
          placeholder="Search by name, city, or state"
          className="md:col-span-2"
        />

        <div>
          <label className="block mb-1 text-sm font-medium">Status</label>
          <select
            className="w-full rounded-md border px-3 py-2 bg-white dark:bg-zinc-900"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | string)}
          >
            <option value="ALL">All</option>
            {allStatuses.map((s) => (
              <option key={s} value={s}>
                {s.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mb-6 flex justify-end">
        <ActionButton href="/dashboard/admin/tournament/create" label="➕ Create Tournament" primary />
      </div>

      {loading ? (
        <p className="italic text-gray-500">Loading tournaments…</p>
      ) : filtered.length === 0 ? (
        <p className="italic text-gray-500">No tournaments found.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => {
            const dateText = t.date ? new Date(t.date).toLocaleDateString() : 'Date TBD';
            const status = (t.status ?? '').toString();

            return (
              <Card
                key={t.id}
                as="a"
                href={`/dashboard/admin/tournament/${t.id}`}
                className="cursor-pointer transition hover:shadow-md"
                title={t.name}
              >
                <div className="flex items-center justify-between">
                  <div className="text-xs text-gray-500">{dateText}</div>
                  {status ? (
                    <span className="rounded px-2 py-0.5 text-xs font-semibold bg-gray-100 text-gray-700 dark:bg-zinc-700 dark:text-zinc-200">
                      {status.replace('_', ' ')}
                    </span>
                  ) : null}
                </div>

                <div className="mt-1 text-sm text-gray-600">
                  {t.city || '—'}, {t.state || ''}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </PageWrapper>
  );
}
