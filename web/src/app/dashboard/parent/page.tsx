// File: web/src/app/dashboard/parent/page.tsx
'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/layout/PageHeader';
import SectionWrapper from '@/components/layout/SectionWrapper';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ActionButton from '@/components/ui/ActionButton';
import { useAuthStore } from '@/stores/useAuthStore';
import type { Wrestler } from '@/types/Wrestler';
import type { Tournament } from '@/types/Tournament';

interface ChildData {
  child: Wrestler;
  tournaments: Tournament[];
}

export default function ParentDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const parentId = user?.id;
  const [childrenData, setChildrenData] = useState<ChildData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function fetchChildrenData() {
      try {
        const res = await fetch(`/api/parents/${parentId}/children`);
        if (!res.ok) throw new Error(res.statusText);
        const data: ChildData[] = await res.json();
        setChildrenData(data);
      } catch (err) {
        console.error('Error loading child data:', err);
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    if (parentId) fetchChildrenData();
  }, [parentId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <PageHeader title="👨‍👩‍👧 Parent Dashboard" />
        <p className="text-red-500">
          Something went wrong while fetching your child data. Please try again later.
        </p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <PageHeader title="👨‍👩‍👧 Parent Dashboard" />

      {childrenData.length === 0 && (
        <p className="text-gray-600 italic">
          No children linked to your account yet.
        </p>
      )}

      {childrenData.map(({ child, tournaments }) => (
        <SectionWrapper key={child.id} className="space-y-4">
          {/* Child name as a link */}
          <Link
            href={`/dashboard/parent/athletes/${child.id}`}
            className="text-xl font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            {child.first_name} {child.last_name}
          </Link>

          {/* Child details */}
          <div className="space-y-1 text-sm">
            <p>
              <strong>Weight Class:</strong> {child.weight_class ?? '—'}
            </p>
            <p>
              <strong>Team:</strong> {child.team?.name ?? '—'}
            </p>
            <p>
              <strong>School:</strong> {child.school?.name ?? '—'}
            </p>
          </div>

          {/* Registered tournaments */}
          <SectionWrapper title="Registered Tournaments" className="mt-4">
            {tournaments.length === 0 ? (
              <p className="italic text-gray-500">
                No tournaments registered.
              </p>
            ) : (
              <ul className="space-y-3">
                {tournaments
                  .slice()
                  .sort((a, b) => {
                    const ta = a.start_date
                      ? new Date(a.start_date).getTime()
                      : 0;
                    const tb = b.start_date
                      ? new Date(b.start_date).getTime()
                      : 0;
                    return tb - ta;
                  })
                  .map((t) => (
                    <li
                      key={t.id}
                      className="border p-3 rounded bg-gray-50 dark:bg-zinc-700"
                    >
                      <p className="font-medium dark:text-white">{t.name}</p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {t.start_date
                          ? new Date(t.start_date).toLocaleDateString()
                          : 'TBD'}
                      </p>
                      <div className="mt-2">
                        <ActionButton
                          label="View Tournament"
                          href={`/dashboard/parent/tournaments/${t.id}`}
                          primary
                        />
                      </div>
                    </li>
                  ))}
              </ul>
            )}
          </SectionWrapper>
        </SectionWrapper>
      ))}
    </div>
  );
}
