// File: web/src/app/dashboard/parent/athletes/page.tsx
'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/layout/PageHeader';
import SectionWrapper from '@/components/layout/SectionWrapper';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useAuthStore } from '@/stores/useAuthStore';
import { useParentStore } from '@/stores/useParentStore';
import type { Wrestler } from '@/types/Wrestler';

export default function ParentAthletesPage() {
  const user = useAuthStore((s) => s.user);
  const parentId = user?.id;

  // children: array of { child: Wrestler; tournaments: Tournament[] } | null
  const { children, fetchChildren, loading } = useParentStore((s) => ({
    children: s.children,
    fetchChildren: s.fetchChildren,
    loading: s.loading,
  }));

  useEffect(() => {
    if (parentId) {
      fetchChildren(parentId);
    }
  }, [parentId, fetchChildren]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // extract just the Wrestler objects
  const athleteList: Wrestler[] = (children ?? []).map((ct) => ct.child);

  return (
    <div className="p-6 space-y-6">
      <PageHeader title="👧 My Athletes" />

      {athleteList.length === 0 ? (
        <p className="text-gray-600 italic">
          You haven’t registered or followed any wrestlers yet.
        </p>
      ) : (
        <SectionWrapper>
          <ul className="space-y-4">
            {athleteList.map((child) => (
              <li
                key={child.id}
                className="bg-white dark:bg-zinc-800 rounded-lg shadow p-4 flex items-center justify-between"
              >
                <div>
                  <Link
                    href={`/dashboard/parent/athletes/${child.id}`}
                    className="text-lg font-semibold text-blue-600 hover:underline dark:text-blue-400"
                  >
                    {child.first_name} {child.last_name}
                  </Link>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {child.weight_class ?? 'N/A'} | {child.division ?? 'N/A'}
                  </p>
                </div>
                <Link
                  href={`/dashboard/parent/athletes/${child.id}`}
                  className="inline-block px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
                >
                  Manage
                </Link>
              </li>
            ))}
          </ul>
        </SectionWrapper>
      )}
    </div>
  );
}
