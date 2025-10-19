// web/src/app/dashboard/admin/tournament/[id]/register/page.tsx
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';
import Card from '@/components/ui/Card';
import TextInput from '@/components/ui/TextInput';
import ActionButton from '@/components/ui/ActionButton';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import type { Wrestler } from '@/types/Wrestler';
import { getAllWrestlers } from '@/lib/api/wrestler';
import { registerWrestlers } from '@/lib/api/tournament/tournaments';
import { useAuthStore } from '@/stores/useAuthStore';

export default function RegisterWrestlerToTournamentPage() {
  const { id } = useParams<{ id: string }>();
  const tournamentId = Number(id);
  const router = useRouter();

  // Role gate (Admin/Staff/SuperAdmin)
  const hasRole = useAuthStore((s) => s.hasRole);
  const canAccess = hasRole('Admin') || hasRole('Staff') || hasRole('SuperAdmin');

  const [wrestlers, setWrestlers] = useState<Wrestler[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitLoading, setSubmitLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // UI state
  const [search, setSearch] = useState<string>('');
  const [selected, setSelected] = useState<number[]>([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const list = await getAllWrestlers();
        if (mounted) setWrestlers(list);
      } catch (err) {
        console.error('Failed to load wrestlers:', err);
        if (mounted) setError('Failed to load wrestlers.');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return wrestlers;
    const q = search.toLowerCase();
    return wrestlers.filter((w) =>
      `${w.first_name ?? ''} ${w.last_name ?? ''}`.toLowerCase().includes(q) ||
      (w.weight_class ?? '').toLowerCase().includes(q) ||
      (w.team?.name ?? '').toLowerCase().includes(q) ||
      (w.school?.name ?? '').toLowerCase().includes(q)
    );
  }, [wrestlers, search]);

  const toggleSelect = (idNum: number) => {
    setSelected((prev) =>
      prev.includes(idNum) ? prev.filter((x) => x !== idNum) : [...prev, idNum]
    );
  };

  const allVisibleIds = useMemo<number[]>(
    () => filtered.map((w) => w.id),
    [filtered]
  );
  const allVisibleSelected = useMemo<boolean>(
    () => allVisibleIds.length > 0 && allVisibleIds.every((idNum) => selected.includes(idNum)),
    [allVisibleIds, selected]
  );

  const toggleSelectAllVisible = () => {
    setSelected((prev) => {
      if (allVisibleIds.length === 0) return prev;
      if (allVisibleIds.every((idNum) => prev.includes(idNum))) {
        // unselect all visible
        return prev.filter((idNum) => !allVisibleIds.includes(idNum));
        }
      // select all visible (merge)
      const set = new Set<number>([...prev, ...allVisibleIds]);
      return Array.from(set);
    });
  };

  const handleAttach = async () => {
    if (!canAccess) {
      setError('Not authorized.');
      return;
    }
    if (!tournamentId || Number.isNaN(tournamentId)) {
      setError('Invalid tournament id.');
      return;
    }
    if (selected.length === 0) return;

    setSubmitLoading(true);
    setError(null);
    try {
      // Uses your existing API helper which hits POST /api/tournaments/:id/register-wrestlers
      await registerWrestlers(tournamentId, selected);
      router.push(`/dashboard/admin/tournament/${tournamentId}`);
    } catch (err) {
      console.error('Attach failed:', err);
      setError('Could not attach selected wrestlers to the tournament.');
    } finally {
      setSubmitLoading(false);
    }
  };

  if (!canAccess) {
    return (
      <PageWrapper>
        <SectionHeader title="Register Wrestlers" />
        <Card>
          <p className="text-red-500">You don’t have access to this page.</p>
        </Card>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <SectionHeader title="➕ Attach Wrestlers to Tournament" />

      {error && <p className="text-red-500 text-sm mb-3">{error}</p>}

      <Card>
        <div className="flex flex-col gap-4">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <TextInput
              label="Search Wrestlers"
              value={search}
              onChange={setSearch}
              placeholder="Search by name, weight class, team, or school"
              className="max-w-md"
            />
            <div className="flex items-center gap-3 mt-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={toggleSelectAllVisible}
                />
                Select all (visible)
              </label>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Selected: {selected.length}
              </span>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center gap-3 text-gray-500">
              <LoadingSpinner />
              <span>Loading wrestlers…</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-sm text-gray-500">
              No wrestlers found.{' '}
              <a href="/dashboard/admin/users/create" className="underline text-blue-600">
                Create a new wrestler
              </a>{' '}
              then return here to attach.
            </div>
          ) : (
            <div className="border rounded-xl overflow-hidden">
              <table className="w-full table-auto">
                <thead className="bg-gray-50 dark:bg-zinc-800">
                  <tr>
                    <th className="text-left p-3">Select</th>
                    <th className="text-left p-3">Name</th>
                    <th className="text-left p-3">Weight</th>
                    <th className="text-left p-3">Team</th>
                    <th className="text-left p-3">School</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((w) => {
                    const idNum = w.id;
                    const checked = selected.includes(idNum);
                    return (
                      <tr
                        key={idNum}
                        className="border-t dark:border-zinc-700 hover:bg-gray-50 dark:hover:bg-zinc-800"
                      >
                        <td className="p-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelect(idNum)}
                            aria-label={`Select ${w.first_name} ${w.last_name}`}
                          />
                        </td>
                        <td className="p-3">
                          {w.full_name ?? `${w.first_name} ${w.last_name}`}
                        </td>
                        <td className="p-3">{w.weight_class ?? '—'}</td>
                        <td className="p-3">{w.team?.name ?? '—'}</td>
                        <td className="p-3">{w.school?.name ?? '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-end">
            <ActionButton
              label={submitLoading ? 'Attaching…' : 'Attach Selected'}
              onClick={handleAttach}
              primary
              disabled={submitLoading || selected.length === 0}
            />
          </div>
        </div>
      </Card>
    </PageWrapper>
  );
}
