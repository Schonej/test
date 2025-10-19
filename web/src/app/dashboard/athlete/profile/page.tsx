// web/src/app/dashboard/athlete/profile/page.tsx
'use client';

import { useEffect } from 'react';
import PageWrapper from '@/components/layout/SectionWrapper';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useSession } from '@/lib/hooks/useSession';
import { useWrestlerStore } from '@/stores/useWrestlerStore';
import { getWrestlerInformation } from '@/lib/api/wrestler';

export default function AthleteProfilePage() {
  const { user, isAuthenticated } = useSession();
  const {
    wrestler,
    setWrestler,
    clearWrestler,
    loading,
    setLoading, // 🛠 make sure your store has this
  } = useWrestlerStore();

  useEffect(() => {
    async function fetchWrestler() {
      if (!user || !isAuthenticated || !user.roles.includes('Wrestler')) return;
      try {
        setLoading(true);
        const profile = await getWrestlerInformation(user.id);
        setWrestler(profile);
      } catch (err) {
        console.error('Wrestler profile fetch error:', err);
        clearWrestler();
      } finally {
        setLoading(false);
      }
    }

    fetchWrestler();
  }, [user, isAuthenticated, setWrestler, clearWrestler, setLoading]);

  if (loading || !user || !wrestler) return <LoadingSpinner />;

  return (
    <PageWrapper>
      <div className="max-w-3xl mx-auto bg-white dark:bg-zinc-800 p-6 rounded-xl shadow">
        <h1 className="text-2xl font-bold mb-4 dark:text-white">🏅 Athlete Profile</h1>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <ProfileField label="Full Name" value={user.full_name || '—'} />
          <ProfileField label="Username" value={user.username || '—'} />
          <ProfileField label="Email" value={user.email || '—'} />
          <ProfileField label="Roles" value={user.roles.join(', ') || '—'} />
          <ProfileField label="Sex" value={wrestler.sex || '—'} />
          <ProfileField label="Age Division" value={wrestler.division || '—'} />
          <ProfileField label="Weight Class" value={wrestler.weight_class || '—'} />
          <ProfileField label="Rank" value={(wrestler.state_rank?.toString() || 'Unranked')} />
          <ProfileField label="Record" value={`${wrestler.win_count || 0}W - ${wrestler.loss_count || 0}L`} />
          <ProfileField label="School" value={wrestler.school?.name || '—'} />
          <ProfileField label="Team" value={wrestler.team?.name || '—'} />
          <ProfileField label="Checked In" value={wrestler.checked_in ? 'Yes' : 'No'} />
        </div>
      </div>
    </PageWrapper>
  );
}

function ProfileField({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-sm">
      <div className="text-gray-500 dark:text-gray-300">{label}</div>
      <div className="font-medium text-gray-900 dark:text-white">{value}</div>
    </div>
  );
}
