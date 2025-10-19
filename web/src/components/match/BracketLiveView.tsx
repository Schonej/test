// File: components/match/BracketLiveView.tsx
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import type { Match } from '@/types/Match';

type FetchProps = { tournamentId: number; matches?: undefined; className?: string };
type DirectProps = { matches: Match[]; tournamentId?: undefined; className?: string };
type BracketLiveViewProps = FetchProps | DirectProps;

export default function BracketLiveView(props: BracketLiveViewProps) {
  const [data, setData] = useState<Match[] | null>(Array.isArray((props as DirectProps).matches) ? (props as DirectProps).matches : null);
  const [loading, setLoading] = useState<boolean>(!(Array.isArray((props as DirectProps).matches)));
  const [error, setError] = useState<string | null>(null);

  const isFetchMode = useMemo(
    () => typeof (props as FetchProps).tournamentId === 'number',
    [props]
  );

  useEffect(() => {
    // If matches were provided directly, just use them.
    if (!isFetchMode) {
      setData((props as DirectProps).matches);
      setLoading(false);
      setError(null);
      return;
    }

    const { tournamentId } = props as FetchProps;
    const ac = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/tournaments/${tournamentId}/matches`, { signal: ac.signal });
        if (!res.ok) {
          setError(`Failed to load matches (HTTP ${res.status})`);
          setData(null);
          return;
        }
        const json: unknown = await res.json();
        if (Array.isArray(json)) {
          setData(json as Match[]);
        } else {
          setError('Unexpected response format.');
          setData(null);
        }
      } catch (e) {
        if (!(e instanceof DOMException && e.name === 'AbortError')) {
          setError(e instanceof Error ? e.message : 'Unknown error.');
        }
      } finally {
        setLoading(false);
      }
    }

    load();
    return () => ac.abort();
  }, [isFetchMode, props]);

  if (loading) return <LoadingSpinner size="md" />;
  if (error) return <p className="text-red-500 text-sm">{error}</p>;
  if (!data || data.length === 0) return <p className="text-gray-500 italic">No matches found.</p>;

  return (
    <Card title="Bracket View" className={`overflow-x-auto ${props.className ?? ''}`}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.map((m) => (
          <div key={m.id} className="p-3 rounded-xl border border-accent/30 bg-primary text-white">
            <p className="font-semibold">Mat {m.matNumber ?? '—'}</p>
            <p className="text-sm">
              {m.competitor1?.full_name ?? `#${m.competitor1Id ?? 'TBD'}`} <span className="text-accent/80">vs</span>{' '}
              {m.competitor2?.full_name ?? `#${m.competitor2Id ?? 'TBD'}`}
            </p>
            <p className="text-xs text-accent/80">Round {m.round ?? '—'}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}
