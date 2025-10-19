// File: web/src/app/dashboard/admin/system/page.tsx
'use client';

import React, { useEffect, useState } from 'react';
//import { useRouter } from 'next/navigation';
import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';
import Card from '@/components/ui/Card';
import ActionButton from '@/components/ui/ActionButton';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useSession } from '@/lib/hooks/useSession';
import { getAdminDashboardMetrics, getGlobalUserCounts } from '@/lib/api/admin/admin';

export default function AdminSystemPage() {
  //const router = useRouter();
  const { user, isAuthenticated } = useSession();

  // Gate: SuperAdmin only
  const canView = Boolean(user?.roles?.includes('SuperAdmin'));

  const [stats, setStats] = useState<{
    totalUsers: number;
    totalTournaments: number;
    totalMatches: number;
  } | null>(null);

  const [roleCounts, setRoleCounts] = useState<{ role: string; count: number }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    // Don’t fetch until we know auth + role and are allowed
    if (!isAuthenticated || !canView) {
      setLoading(false);
      return;
    }

    let mounted = true;
    (async () => {
      try {
        setError(null);
        const [dashboard, roleData] = await Promise.all([
          getAdminDashboardMetrics(),
          getGlobalUserCounts(),
        ]);
        if (!mounted) return;
        setStats(dashboard);
        setRoleCounts(roleData);
      } catch (err) {
        if (!mounted) return;
        const msg = err instanceof Error ? err.message : 'Failed to load system stats.';
        setError(msg);
        console.error('❌ Failed to load system stats:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [isAuthenticated, canView]);

  // Not logged in
  if (!isAuthenticated) {
    return (
      <PageWrapper>
        <SectionHeader title="⚙️ System Admin Panel" />
        <Card>
          <p className="text-gray-700">Please log in to view this page.</p>
          <div className="mt-4">
            <ActionButton href="/login" label="Go to Login" primary />
          </div>
        </Card>
      </PageWrapper>
    );
  }

  // Authenticated but not authorized
  if (!canView) {
    return (
      <PageWrapper>
        <SectionHeader title="⚙️ System Admin Panel" />
        <Card>
          <p className="text-red-500 font-medium">403 — SuperAdmin access required.</p>
          <p className="text-sm text-gray-500 mt-1">
            You don’t have permission to access this page.
          </p>
          <div className="mt-4 flex gap-2">
            <ActionButton href="/dashboard" label="Back to Dashboard" />
          </div>
        </Card>
      </PageWrapper>
    );
  }

  // Authorized view
  return (
    <PageWrapper>
      <SectionHeader title="⚙️ System Admin Panel" />

      {loading && (
        <div className="py-8">
          <LoadingSpinner />
          <p className="text-center text-gray-500 mt-2">Loading system stats…</p>
        </div>
      )}

      {!loading && error && (
        <p className="text-red-500 text-sm italic mt-2">{error}</p>
      )}

      {!loading && stats && (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 mt-4">
          <Card title="👥 Total Users">{stats.totalUsers}</Card>
          <Card title="🏆 Tournaments">{stats.totalTournaments}</Card>
          <Card title="🤼 Matches">{stats.totalMatches}</Card>
        </div>
      )}

      {!loading && roleCounts && roleCounts.length > 0 && (
        <div className="mt-6 space-y-2">
          <h2 className="font-semibold text-lg">User Counts by Role</h2>
          <ul className="text-sm text-gray-700">
            {roleCounts.map(({ role, count }) => (
              <li key={role || `role-${count}`}>
                <strong>{role}:</strong> {count}
              </li>
            ))}
          </ul>
        </div>
      )}

      {!loading && (
        <div className="mt-6 space-x-4">
          <ActionButton href="/dashboard/admin/tournament" label="View All Tournaments" />
          <ActionButton href="/dashboard/admin/users" label="View Users" />
        </div>
      )}
    </PageWrapper>
  );
}
