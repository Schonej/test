// File: web/src/app/dashboard/admin/users/page.tsx
'use client';

import React, { useEffect, useState } from 'react';
import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useSession } from '@/lib/hooks/useSession';
import { getGlobalUserCounts, type UserCount } from '@/lib/api/admin/admin';

export default function AdminUsersPage() {
  const { user, isAuthenticated } = useSession();

  // SuperAdmin-only gate
  const canView = Boolean(user?.roles?.includes('SuperAdmin'));

  const [loading, setLoading] = useState<boolean>(true);
  const [counts, setCounts] = useState<UserCount[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Don’t fetch until we know auth + role
    if (!isAuthenticated || !canView) return;

    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getGlobalUserCounts(false);
        if (mounted) setCounts(data);
      } catch (err) {
        if (mounted) {
          const msg = err instanceof Error ? err.message : 'Failed to load user counts.';
          setError(msg);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [isAuthenticated, canView]);

  if (!isAuthenticated) {
    return (
      <PageWrapper>
        <SectionHeader title="User Management" />
        <p className="text-gray-600">Please log in to view this page.</p>
      </PageWrapper>
    );
  }

  if (!canView) {
    return (
      <PageWrapper>
        <SectionHeader title="User Management" />
        <Card>
          <p className="text-red-500 font-medium">403 – SuperAdmin access required.</p>
          <p className="text-sm text-gray-500 mt-1">
            Your account does not have permission to view this page.
          </p>
        </Card>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <SectionHeader
        title="🧑‍💼 User Management"
        subtitle="SuperAdmin tools to view and manage users"
      />

      {loading ? (
        <div className="py-8">
          <LoadingSpinner />
          <p className="text-center text-gray-500 mt-2">Loading user metrics…</p>
        </div>
      ) : error ? (
        <Card>
          <p className="text-red-600">{error}</p>
        </Card>
      ) : (
        <>
          {/* Quick metrics */}
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 mt-4">
            {counts?.map(({ role, count }) => (
              <Card key={role} title={role}>
                <div className="text-2xl font-semibold">{count}</div>
              </Card>
            ))}
          </div>

          {/* Placeholder for future table/actions */}
          <Card className="mt-6">
            <h3 className="text-lg font-semibold">Directory</h3>
            <p className="text-gray-500 mt-2">
              Full user directory and role management coming soon.
            </p>
          </Card>
        </>
      )}
    </PageWrapper>
  );
}
