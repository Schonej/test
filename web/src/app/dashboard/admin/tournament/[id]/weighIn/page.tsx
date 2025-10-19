'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import TournamentHeader from '@/components/tournament/TournamentHeader';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';
import Card from '@/components/ui/Card';
import TextInput from '@/components/ui/TextInput';
import ActionButton from '@/components/ui/ActionButton';
import Button from '@/components/ui/Button';

import type { Tournament } from '@/types/Tournament';

// ---- Types for queue items (aligned to your server) ----
type WeighInSource = 'ONSITE' | 'HOME';
type WeighInStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
type FilterStatus = 'ALL' | WeighInStatus;
type FilterSource = 'ALL' | WeighInSource;

interface UserSummary {
  id: number;
  full_name?: string;
  first_name?: string;
  last_name?: string;
  team?: { name?: string } | null;
  school?: { name?: string } | null;
}

interface WeighInItem {
  id: number;
  wrestlerId?: number | null;
  userId?: number | null;

  source: WeighInSource;
  status: WeighInStatus;
  weight?: number | null;
  unit?: 'LBS' | 'KG';
  recorded_at?: string | null;

  attestedByParent?: boolean | null;
  photoUrl?: string | null;
  verifiedByUserId?: number | null;
  verifiedAt?: string | null;
  reviewNotes?: string | null;

  user?: UserSummary | null;
  wrestler?: { id: number; user?: UserSummary | null } | null;
}

// ---- Utils ----
function fmtName(u?: UserSummary | null, fallbackId?: number | null) {
  if (!u) return fallbackId ? `#${fallbackId}` : '—';
  if (u.full_name?.trim()) return u.full_name;
  const n = [u.first_name, u.last_name].filter(Boolean).join(' ').trim();
  return n || (fallbackId ? `#${fallbackId}` : '—');
}
function orgLine(u?: UserSummary | null) {
  return u?.team?.name || u?.school?.name || '';
}
function fmtDateTime(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
}

export default function TournamentWeighInPage() {
  const { id } = useParams();
  const tournamentId = Number(id);

  // Page state
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('PENDING');
  const [sourceFilter, setSourceFilter] = useState<FilterSource>('ALL');
  const [mineOnly, setMineOnly] = useState(false);
  const [search, setSearch] = useState('');

  // Data
  const [rows, setRows] = useState<WeighInItem[]>([]);
  const [rowBusy, setRowBusy] = useState<Record<number, boolean>>({});

  const fetchTournament = useCallback(async () => {
    const res = await fetch(`/api/tournaments/${tournamentId}`);
    if (!res.ok) throw new Error(`Tournament fetch failed (${res.status})`);
    const data = (await res.json()) as Tournament;
    setTournament(data);
  }, [tournamentId]);

  const fetchWeighIns = useCallback(async () => {
    const params = new URLSearchParams();
    if (statusFilter !== 'ALL') params.set('status', statusFilter);
    if (sourceFilter !== 'ALL') params.set('source', sourceFilter);
    if (mineOnly) params.set('mine', '1');

    const url = `/api/tournaments/${tournamentId}/weigh-ins${params.toString() ? `?${params}` : ''}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Weigh-ins fetch failed (${res.status})`);
    const list = (await res.json()) as WeighInItem[];
    setRows(Array.isArray(list) ? list : []);
  }, [tournamentId, statusFilter, sourceFilter, mineOnly]);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      await Promise.all([fetchTournament(), fetchWeighIns()]);
    } catch (e) {
      console.error(e);
      setFetchError('Failed to load weigh-ins.');
    } finally {
      setLoading(false);
    }
  }, [fetchTournament, fetchWeighIns]);

  useEffect(() => {
    if (tournamentId) void refreshAll();
  }, [tournamentId, refreshAll]);

  // Re-fetch when filters change
  useEffect(() => {
    if (!tournamentId) return;
    setLoading(true);
    setFetchError(null);
    fetchWeighIns()
      .catch((e) => {
        console.error(e);
        setFetchError('Failed to load weigh-ins.');
      })
      .finally(() => setLoading(false));
  }, [tournamentId, statusFilter, sourceFilter, mineOnly, fetchWeighIns]);

  const unit = tournament?.weigh_in_unit ?? 'LBS';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => {
      const u = r.user || r.wrestler?.user || null;
      const nm = fmtName(u, r.userId ?? r.wrestlerId).toLowerCase();
      return nm.includes(q) || String(r.userId ?? r.wrestlerId ?? '').includes(q);
    });
  }, [rows, search]);

  // Approve / Reject
  const verify = async (row: WeighInItem, next: WeighInStatus) => {
    const withNote = true;
    const noteDefault = row.reviewNotes ?? '';
    const note = withNote
      ? window.prompt(
          next === 'REJECTED'
            ? 'Reject note (required):'
            : 'Approve note (optional):',
          noteDefault
        ) ?? ''
      : '';

    if (next === 'REJECTED' && !note.trim()) return; // require note on reject

    setRowBusy((m) => ({ ...m, [row.id]: true }));
    const prev = row;

    // optimistic update
    setRows((list) =>
      list.map((it) => (it.id === row.id ? { ...it, status: next, reviewNotes: note || it.reviewNotes } : it))
    );

    try {
      const res = await fetch(
        `/api/tournaments/${tournamentId}/weigh-ins/${row.id}/verify`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: next, reviewNotes: note || undefined }),
        }
      );
      if (!res.ok) throw new Error(`Verify failed (${res.status})`);
      const updated = (await res.json()) as WeighInItem;

      // sync with server truth
      setRows((list) => list.map((it) => (it.id === row.id ? { ...it, ...updated } : it)));
    } catch (e) {
      console.error(e);
      // revert
      setRows((list) => list.map((it) => (it.id === row.id ? prev : it)));
      alert('Failed to update. Please try again.');
    } finally {
      setRowBusy((m) => ({ ...m, [row.id]: false }));
    }
  };

  if (loading || !tournament) return <LoadingSpinner />;

  return (
    <PageWrapper>
      <SectionHeader title="Weigh-In Review" />
      <TournamentHeader Tournament={tournament} />

      {/* Filters */}
      <Card>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {/* Status */}
          <div>
            <label className="block text-sm font-medium mb-1">Status</label>
            <select
              className="w-full border rounded-md px-3 py-2 bg-white dark:bg-zinc-900"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as FilterStatus)}
            >
              {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>

          {/* Source */}
          <div>
            <label className="block text-sm font-medium mb-1">Source</label>
            <select
              className="w-full border rounded-md px-3 py-2 bg-white dark:bg-zinc-900"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value as FilterSource)}
            >
              {(['ALL', 'ONSITE', 'HOME'] as const).map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>

          {/* Mine only */}
          <div className="flex items-end">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} />
              <span className="text-sm">Only items I verified</span>
            </label>
          </div>

          {/* Search */}
          <TextInput
            label="Search (name or ID)"
            value={search}
            onChange={setSearch}
            placeholder="e.g. Garcia or 1023"
          />
        </div>

        <div className="mt-4 flex items-center justify-between">
          {fetchError ? (
            <span className="text-sm text-red-600">{fetchError}</span>
          ) : (
            <span className="text-sm text-zinc-500">
              Showing {filtered.length} of {rows.length} • unit: {unit}
            </span>
          )}
          <ActionButton label="Refresh" onClick={refreshAll} />
        </div>
      </Card>

      {/* Queue Table */}
      <Card className="mt-4">
        {filtered.length === 0 ? (
          <p className="text-sm text-zinc-500">No weigh-ins match the current filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-100 dark:bg-zinc-700">
                <tr>
                  <th className="p-2 text-left">Wrestler</th>
                  <th className="p-2 text-left">Source</th>
                  <th className="p-2 text-left">Weight</th>
                  <th className="p-2 text-left">Attestation</th>
                  <th className="p-2 text-left">Photo</th>
                  <th className="p-2 text-left">Submitted</th>
                  <th className="p-2 text-left">Status</th>
                  <th className="p-2 text-left">Reviewer</th>
                  <th className="p-2 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => {
                  const u = r.user || r.wrestler?.user || null;
                  const nm = fmtName(u, r.userId ?? r.wrestlerId);
                  const org = orgLine(u);
                  const busy = rowBusy[r.id] === true;

                  return (
                    <tr key={r.id} className="border-t">
                      <td className="p-2">
                        <div className="font-medium">{nm}</div>
                        {org ? <div className="text-xs text-zinc-500">{org}</div> : null}
                      </td>
                      <td className="p-2">{r.source}</td>
                      <td className="p-2">
                        {r.weight != null ? `${r.weight} ${unit || r.unit || ''}` : '—'}
                      </td>
                      <td className="p-2">{r.attestedByParent ? '✅' : '—'}</td>
                      <td className="p-2">
                        {r.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={r.photoUrl}
                            alt="weigh-in"
                            className="h-10 w-10 object-cover rounded cursor-pointer border"
                            onClick={() => window.open(r.photoUrl as string, '_blank')}
                          />
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="p-2">{fmtDateTime(r.recorded_at)}</td>
                      <td className="p-2">
                        <span
                          className={[
                            'px-2 py-1 rounded text-xs font-semibold',
                            r.status === 'PENDING'
                              ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                              : r.status === 'APPROVED'
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
                          ].join(' ')}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="p-2">{r.verifiedByUserId ?? '—'}</td>
                      <td className="p-2">
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="success"
                            disabled={busy || r.status === 'APPROVED'}
                            onClick={() => verify(r, 'APPROVED')}
                          >
                            {busy ? 'Saving…' : 'Approve'}
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={busy || r.status === 'REJECTED'}
                            onClick={() => verify(r, 'REJECTED')}
                          >
                            {busy ? 'Saving…' : 'Reject'}
                          </Button>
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
