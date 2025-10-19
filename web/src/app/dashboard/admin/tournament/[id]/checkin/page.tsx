// web/src/app/dashboard/admin/tournament/[id]/checkin/page.tsx
'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';

import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';
import Card from '@/components/ui/Card';
import TextInput from '@/components/ui/TextInput';
import ActionButton from '@/components/ui/ActionButton';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

import type { Tournament } from '@/types/Tournament';
import type { Wrestler } from '@/types/Wrestler';
import { useAuthStore } from '@/stores/useAuthStore';

type CheckFilter = 'ALL' | 'YES' | 'NO';
type RosterRow = Wrestler; // use your existing Wrestler shape (no widening)

export default function TournamentCheckInPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const tournamentId = Number(params.id);

  // ---- Role gate (UI only; server should also enforce) ----
  const hasRole = useAuthStore((s) => s.hasRole);
  const allowed = hasRole('Admin') || hasRole('Staff') || hasRole('SuperAdmin');

  // ---- Page state ----
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // roster local state
  const [roster, setRoster] = useState<RosterRow[]>([]);
  const [busyById, setBusyById] = useState<Record<number, boolean>>({});
  const [seedDraft, setSeedDraft] = useState<Record<number, string>>({});

  // filters
  const [search, setSearch] = useState('');
  const [divisionFilter, setDivisionFilter] = useState<'ALL' | string>('ALL');
  const [weightFilter, setWeightFilter] = useState<'ALL' | string>('ALL');
  const [checkFilter, setCheckFilter] = useState<CheckFilter>('ALL');

  // ---- Fetch ----
  const fetchTournament = useCallback(async () => {
    const res = await fetch(`/api/tournaments/${tournamentId}`);
    if (!res.ok) throw new Error(`Tournament fetch failed (${res.status})`);
    const data = (await res.json()) as Tournament;
    setTournament(data);

    const list = (data.tournamentWrestlers || []) as unknown as RosterRow[];
    setRoster(list);

    const draft: Record<number, string> = {};
    for (const w of list) {
      const s = typeof w.seedNumber === 'number' && Number.isFinite(w.seedNumber) ? String(w.seedNumber) : '';
      draft[w.id] = s;
    }
    setSeedDraft(draft);
  }, [tournamentId]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await fetchTournament();
    } catch {
      setError('Failed to load roster.');
    } finally {
      setLoading(false);
    }
  }, [fetchTournament]);

  useEffect(() => {
    if (tournamentId) void refresh();
  }, [tournamentId, refresh]);

  // ---- Helpers ----
  const nameOf = (row: RosterRow): string => {
    if (row.full_name && row.full_name.trim().length > 0) return row.full_name;
    const parts = [row.first_name, row.last_name].filter(Boolean);
    const joined = parts.join(' ').trim();
    return joined || `#${row.id}`;
  };

  const orgOf = (row: RosterRow): string => row.team?.name ?? row.school?.name ?? '';

  const divisionOf = (row: RosterRow): string => row.division ?? '';

  const weightClassOf = (row: RosterRow): string => row.weight_class ?? '';

  const isCheckedIn = (row: RosterRow): boolean => Boolean(row.checked_in);

  const weighInLabel = (row: RosterRow): string => {
    if (row.has_weighed_in) {
      const val = typeof row.weight_at_weigh_in === 'number' ? `${row.weight_at_weigh_in} lbs` : '';
      return `✅ ${val}`.trim();
    }
    return '❌ No';
  };

  const paramUserId = (row: RosterRow): number => {
    // Prefer the related User id if present; fallback to row id
    return typeof row.user?.id === 'number' ? row.user.id : row.id;
  };

  // ---- Derived filter options ----
  const divisions = useMemo(() => {
    const set = new Set<string>();
    for (const w of roster) {
      const d = divisionOf(w);
      if (d) set.add(d);
    }
    return Array.from(set.values());
  }, [roster]);

  const weights = useMemo(() => {
    const set = new Set<string>();
    for (const w of roster) {
      const wc = weightClassOf(w);
      if (wc) set.add(wc);
    }
    return Array.from(set.values());
  }, [roster]);

  // ---- Filtering ----
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roster.filter((w) => {
      const full = nameOf(w).toLowerCase();
      const matchesSearch = q ? full.includes(q) || String(w.id).includes(q) : true;

      const div = divisionOf(w);
      const matchesDiv = divisionFilter === 'ALL' ? true : div === divisionFilter;

      const wc = weightClassOf(w);
      const matchesWeight = weightFilter === 'ALL' ? true : wc === weightFilter;

      const checked = isCheckedIn(w);
      const matchesCheck =
        checkFilter === 'ALL' ? true : checkFilter === 'YES' ? checked : !checked;

      return matchesSearch && matchesDiv && matchesWeight && matchesCheck;
    });
  }, [roster, search, divisionFilter, weightFilter, checkFilter]);

  // ---- Actions ----
  const toggleCheckIn = async (row: RosterRow) => {
    const uid = paramUserId(row); // for API path
    const rowId = row.id;         // for local optimistic UI
    setBusyById((m) => ({ ...m, [rowId]: true }));
    const prev = roster;

    // optimistic flip
    setRoster((list) =>
      list.map((w) => (w.id === rowId ? { ...w, checked_in: !isCheckedIn(w) } : w))
    );

    try {
      const res = await fetch(
        `/api/tournaments/${tournamentId}/wrestlers/${uid}/check-in`,
        { method: 'PUT' }
      );
      if (!res.ok) throw new Error(`check-in failed (${res.status})`);
      await fetchTournament(); // ground truth
    } catch {
      alert('Failed to toggle check-in. Reverting.');
      setRoster(prev);
    } finally {
      setBusyById((m) => ({ ...m, [rowId]: false }));
    }
  };

  const saveSeed = async (row: RosterRow) => {
    const uid = paramUserId(row);
    const rowId = row.id;
    const raw = seedDraft[rowId] ?? '';
    const parsed = raw === '' ? 0 : Number(raw);
    if (!Number.isFinite(parsed) || parsed < 0) {
      alert('Seed must be a non-negative number.');
      return;
    }

    setBusyById((m) => ({ ...m, [rowId]: true }));
    const prev = roster;

    // optimistic set (store on your Wrestler shape as seedNumber)
    setRoster((list) =>
      list.map((w) => (w.id === rowId ? { ...w, seedNumber: parsed } : w))
    );

    try {
      const res = await fetch(
        `/api/tournaments/${tournamentId}/wrestlers/${uid}/seed`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          // server expects "seed"
          body: JSON.stringify({ seed: parsed }),
        }
      );
      if (!res.ok) throw new Error(`seed update failed (${res.status})`);
      await fetchTournament();
    } catch {
      alert('Failed to save seed. Reverting.');
      setRoster(prev);
    } finally {
      setBusyById((m) => ({ ...m, [rowId]: false }));
    }
  };

  // ---- Render ----
  if (!allowed) {
    return (
      <PageWrapper>
        <SectionHeader title="Roster — Check-In & Seeding" />
        <Card>
          <p className="text-sm text-red-600">403 — You don’t have access to this page.</p>
        </Card>
      </PageWrapper>
    );
  }

  if (loading || !tournament) return <LoadingSpinner />;

  return (
    <PageWrapper>
      <SectionHeader title="Roster — Check-In & Seeding" />

      {/* Top actions row (since SectionHeader has no rightContent) */}
      <div className="flex justify-end mb-4">
        <Button
          size="sm"
          onClick={() =>
            router.push(`/dashboard/admin/tournament/${tournamentId}/register`)
          }
        >
          Add Wrestler
        </Button>
      </div>

      {error && (
        <Card>
          <p className="text-sm text-red-600">{error}</p>
        </Card>
      )}

      {/* Filters */}
      <Card>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <TextInput
            label="Search (name or ID)"
            value={search}
            onChange={setSearch}
            placeholder="e.g. Taylor or 1023"
          />

          {/* Division */}
          <div>
            <label className="block text-sm font-medium mb-1">Division</label>
            <select
              className="w-full border rounded-md px-3 py-2 bg-white dark:bg-zinc-900"
              value={divisionFilter}
              onChange={(e) => setDivisionFilter(e.target.value as 'ALL' | string)}
            >
              <option value="ALL">All</option>
              {divisions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Weight Class */}
          <div>
            <label className="block text-sm font-medium mb-1">Weight Class</label>
            <select
              className="w-full border rounded-md px-3 py-2 bg-white dark:bg-zinc-900"
              value={weightFilter}
              onChange={(e) => setWeightFilter(e.target.value as 'ALL' | string)}
            >
              <option value="ALL">All</option>
              {weights.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>

          {/* Checked-In */}
          <div>
            <label className="block text-sm font-medium mb-1">Checked-In</label>
            <select
              className="w-full border rounded-md px-3 py-2 bg-white dark:bg-zinc-900"
              value={checkFilter}
              onChange={(e) => setCheckFilter(e.target.value as CheckFilter)}
            >
              <option value="ALL">All</option>
              <option value="YES">Checked-In</option>
              <option value="NO">Not Checked</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex justify-between items-center">
          <span className="text-sm text-zinc-500">
            Showing {filtered.length} of {roster.length}
          </span>
          <ActionButton label="Refresh" onClick={refresh} />
        </div>
      </Card>

      {/* Table */}
      <Card className="mt-4">
        {filtered.length === 0 ? (
          <p className="text-sm text-zinc-500">No wrestlers match the current filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-100 dark:bg-zinc-700">
                <tr>
                  <th className="p-2 text-left">Wrestler</th>
                  <th className="p-2 text-left">Division</th>
                  <th className="p-2 text-left">Weight Class</th>
                  <th className="p-2 text-left">Weighed In</th>
                  <th className="p-2 text-left">Check-In</th>
                  <th className="p-2 text-left">Seed</th>
                  <th className="p-2 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((w) => {
                  const full = nameOf(w);
                  const org = orgOf(w);
                  const weighedIn = weighInLabel(w);
                  const checkedIn = isCheckedIn(w);
                  const seedVal =
                    typeof w.seedNumber === 'number' && Number.isFinite(w.seedNumber)
                      ? String(w.seedNumber)
                      : '';

                  const pending = busyById[w.id] === true;

                  return (
                    <tr key={w.id} className="border-t">
                      <td className="p-2">
                        <div className="font-medium">{full}</div>
                        {org ? <div className="text-xs text-zinc-500">{org}</div> : null}
                      </td>
                      <td className="p-2">{divisionOf(w) || '—'}</td>
                      <td className="p-2">{weightClassOf(w) || '—'}</td>
                      <td className="p-2">{weighedIn}</td>

                      {/* Check-in toggle */}
                      <td className="p-2">
                        <button
                          className={[
                            'px-2 py-1 rounded border',
                            checkedIn
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : 'bg-gray-100 text-gray-700 dark:bg-zinc-700 dark:text-zinc-200',
                          ].join(' ')}
                          disabled={pending}
                          onClick={() => toggleCheckIn(w)}
                        >
                          {pending ? 'Saving…' : checkedIn ? 'Checked-In' : 'Not Checked'}
                        </button>
                      </td>

                      {/* Seed input */}
                      <td className="p-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={0}
                            className="w-20 p-1 border rounded"
                            value={seedDraft[w.id] ?? seedVal}
                            onChange={(e) =>
                              setSeedDraft((m) => ({ ...m, [w.id]: e.target.value }))
                            }
                          />
                          <Button
                            size="sm"
                            variant="secondary"
                            disabled={pending}
                            onClick={() => saveSeed(w)}
                          >
                            {pending ? 'Saving…' : 'Save'}
                          </Button>
                        </div>
                      </td>

                      {/* Actions (extensible) */}
                      <td className="p-2">
                        <div className="flex flex-wrap gap-2">
                          {/* Future: message coach/parent, open profile, etc. */}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </PageWrapper>
  );
}
