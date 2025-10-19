'use client';

import React, { useEffect, useState } from 'react';
import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';
import Card from '@/components/ui/Card';
import { getDashboardStats } from '../../../lib/api/admin/getDashboardStats'; // optional, depends on existing code

export default function SuperAdminPage() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalTournaments: 0,
    totalMatches: 0,
  });

  useEffect(() => {
    // Replace with real API once available
    const loadStats = async () => {
      try {
        const data = await getDashboardStats();
       // const data = await res.json();
        setStats(data);
      } catch (err) {
        console.error('Failed to load stats:', err);
      }
    };

    loadStats();
  }, []);

  return (
    <PageWrapper>
      <SectionHeader title="🛡️ Super Admin Dashboard" />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card title="Total Users">
          <p className="text-2xl font-semibold">{stats.totalUsers}</p>
        </Card>
        <Card title="Tournaments">
          <p className="text-2xl font-semibold">{stats.totalTournaments}</p>
        </Card>
        <Card title="Matches">
          <p className="text-2xl font-semibold">{stats.totalMatches}</p>
        </Card>
      </div>

      <div className="mt-6">
        <h2 className="text-xl font-bold mb-2">System Controls</h2>
        <ul className="list-disc list-inside text-sm text-gray-700">
          <li>Manage Admin Users (coming soon)</li>
          <li>Force database sync (coming soon)</li>
          <li>Reset tournament data (coming soon)</li>
        </ul>
      </div>
    </PageWrapper>
  );
}
