// web/src/app/dashboard/admin/page.tsx
'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { useSession } from '@/lib/hooks/useSession'; // ✅ Corrected path

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user } = useSession(); // ✅ Already correct usage

  const handleCreateTournament = () => {
    router.push('/dashboard/admin/tournaments/create');
  };

  const handleViewTournaments = () => {
    router.push('/dashboard/admin/tournament');
  };

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">🏟️ Admin Dashboard</h1>

      <Card title={`Welcome, ${user?.full_name || 'Admin'} 👋`}>
        <p className="mb-4">You can manage your tournaments below.</p>
        <div className="flex gap-4">
          <Button variant="primary" onClick={handleCreateTournament}>
            Create Tournament
          </Button>
          <Button variant="secondary" onClick={handleViewTournaments}>
            View All Tournaments
          </Button>
        </div>
      </Card>
    </div>
  );
}
