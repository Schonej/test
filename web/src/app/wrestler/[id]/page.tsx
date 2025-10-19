// File: web/src/app/dashboard/athlete/wrestler/[id]/page.tsx
'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import PageWrapper from '@/components/layout/SectionWrapper';
import SectionHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Image from 'next/image';
import { getWrestlerInformation } from '@/lib/api/wrestler';
import type { Wrestler } from '@/types/Wrestler';

export default function WrestlerDetailPage() {
  const { id } = useParams();
  const [data, setData] = useState<Wrestler | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchWrestler() {
      try {
        const wrestler = await getWrestlerInformation(Number(id));
        setData(wrestler);
      } catch (err) {
        console.error('Error loading wrestler:', err);
        setData(null);
      } finally {
        setLoading(false);
      }
    }

    if (id) fetchWrestler();
  }, [id]);

  if (loading) return <LoadingSpinner />;

  if (!data) {
    return (
      <PageWrapper>
        <p className="text-red-500">Wrestler not found.</p>
      </PageWrapper>
    );
  }

  const {
    full_name,
    first_name,
    last_name,
    profile_picture_url,
    weight_class,
    division,
    win_count,
    loss_count,
    school,
    team,
  } = data;

  return (
    <PageWrapper>
      <SectionHeader
        title={full_name || `${first_name ?? ''} ${last_name ?? ''}`.trim()}
      />

      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
        <div className="w-32 h-32 relative rounded-full overflow-hidden border">
          {profile_picture_url ? (
            <Image
              src={profile_picture_url}
              alt={full_name || 'Wrestler'}
              width={128}
              height={128}
              className="rounded-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gray-300 rounded-full" />
          )}
        </div>

        <div className="text-sm text-left space-y-2 w-full max-w-md">
          <p>
            <strong>Weight Class:</strong> {weight_class || '—'}
          </p>
          <p>
            <strong>Division:</strong> {division || '—'}
          </p>
          <p>
            <strong>School:</strong> {school?.name || '—'}
          </p>
          <p>
            <strong>Team:</strong> {team?.name || '—'}
          </p>
          <p>
            <strong>Record:</strong> {win_count ?? 0} – {loss_count ?? 0}
          </p>
        </div>
      </div>
    </PageWrapper>
  );
}
