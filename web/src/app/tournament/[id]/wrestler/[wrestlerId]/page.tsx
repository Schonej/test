'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';

import { useTournamentStore } from '@/stores';
import { getPublicWrestlerInformation } from '@/lib/api/wrestler';
import { Wrestler } from '@/types/Wrestler';

export default function WrestlerPage() {
  const { wrestlerId } = useParams<{ wrestlerId: string }>();
  const { tournament } = useTournamentStore();

  const [wrestler, setWrestler] = useState<Wrestler | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = Number(wrestlerId);
    const localWrestler = tournament?.tournamentWrestlers?.find((w) => w.id === id);

    if (localWrestler) {
      setWrestler(localWrestler);
      setLoading(false);
    } else {
      const fetchWrestler = async () => {
        try {
          const data = await getPublicWrestlerInformation(id);
          setWrestler(data);
        } catch (err) {
          console.error('Error fetching wrestler:', err);
          setError('Failed to load wrestler info.');
        } finally {
          setLoading(false);
        }
      };
      fetchWrestler();
    }
  }, [wrestlerId, tournament]);

  if (loading) return <div className="p-4">Loading wrestler...</div>;
  if (error) return <div className="p-4 text-red-500">{error}</div>;
  if (!wrestler) return <div className="p-4 text-gray-500">No wrestler data found.</div>;

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-4 bg-white dark:bg-zinc-800 rounded-lg shadow">
      <h1 className="text-2xl font-bold text-blue-600">{wrestler.full_name}</h1>

      <div className="flex gap-4 items-center">
        {wrestler.profile_picture_url ? (
          <Image
            src={wrestler.profile_picture_url}
            alt={wrestler.full_name || 'Wrestler Image'}
            width={150}
            height={150}
            className="rounded-md border"
          />
        ) : (
          <div className="w-[150px] h-[150px] flex items-center justify-center bg-gray-200 dark:bg-zinc-700 rounded-md text-sm text-gray-500">
            No Image
          </div>
        )}

        <div className="space-y-1 text-sm">
          <p><strong>Weight Class:</strong> {wrestler?.user?.weight_class || '—'}</p>
          <p><strong>Division:</strong> {wrestler.division || '—'}</p>
          <p><strong>School:</strong> {wrestler?.user?.school?.name || '—'}</p>
          <p><strong>Team:</strong> {wrestler?.user?.team?.name || '—'}</p>
          <p><strong>Wins:</strong> {wrestler.win_count ?? 0}</p>
          <p><strong>Losses:</strong> {wrestler.loss_count ?? 0}</p>
          <p><strong>Tournament Seed:</strong> {wrestler?.seedNumber ?? 0}</p>
          <p><strong>State Rank:</strong> {wrestler?.user?.state_rank ?? 0}</p>
        </div>
      </div>
    </div>
  );
}
