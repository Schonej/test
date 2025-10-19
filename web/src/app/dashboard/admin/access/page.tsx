// web/src/app/dashboard/admin/access/page.tsx
'use client';

import React, { useEffect, useState } from 'react';
import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';
import Card from '@/components/ui/Card';
//import type { Tournament } from '@/types/Tournament';
import { getRoleAssignments } from '@/lib/api/admin/admin';
import { useTournamentStore } from '@/stores/useTournamentStore';

export default function AdminAccessPage() {
  const { tournamentList, fetchTournamentList } = useTournamentStore();
  const [roleData, setRoleData] = useState<{
    tournamentId: number;
    role: string;
    count: number;
  }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        await fetchTournamentList();
        const roles = await getRoleAssignments();
        setRoleData(roles);
      } catch (err) {
        console.error('Failed to load role assignments:', err);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [fetchTournamentList]);

  function getTournamentName(id: number): string {
    const t = tournamentList.find(t => t.id === id);
    return t ? t.name : `Tournament #${id}`;
  }

  return (
    <PageWrapper>
      <SectionHeader title="🔐 User Access & Role Assignments" />

      {loading ? (
        <p className="text-gray-500 italic">Loading tournament roles...</p>
      ) : roleData.length === 0 ? (
        <p className="text-gray-500 italic">No role assignments found.</p>
      ) : (
        <div className="space-y-4">
          {roleData.map(({ tournamentId, role, count }) => (
            <Card key={`${tournamentId}-${role}`} title={getTournamentName(tournamentId)}>
              <p className="text-sm text-gray-700">
                <strong>Role:</strong> {role}
              </p>
              <p className="text-sm text-gray-700">
                <strong>Assigned:</strong> {count}
              </p>
            </Card>
          ))}
        </div>
      )}
    </PageWrapper>
  );
}
