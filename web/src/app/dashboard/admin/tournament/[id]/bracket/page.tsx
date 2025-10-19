'use client';

import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';

import SectionWrapper from '@/components/layout/SectionWrapper';
import PageHeader from '@/components/layout/PageHeader';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Button from '@/components/ui/Button';

import BracketSetupForm, { BracketPayload } from '@/components/bracket/BracketSetupForm';
import BracketLiveView from '@/components/bracket/BracketLiveView';

import { useBracketStore } from '@/stores/useBracketStore';
import { getTournamentById } from '@/lib/api/tournament/tournaments';
import { generateBrackets } from '@/lib/api/bracket';

import type { Tournament } from '@/types/Tournament';
import type { Match } from '@/types/Match';

export default function TournamentBracketPage() {
  const { id } = useParams<{ id: string }>();
  const tournamentId = Number(id);

  const { matches, loading, fetchBracket, clearMatches } = useBracketStore();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [building, setBuilding] = useState(false);
  const [lastPayload, setLastPayload] = useState<BracketPayload | null>(null);

  // Load tournament + current bracket snapshot
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const tourney = await getTournamentById(tournamentId);
        if (!mounted) return;
        setTournament(tourney);
      } catch (err) {
        console.error('Failed to load tournament', err);
      } finally {
        fetchBracket(tournamentId).catch(console.error);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [tournamentId, fetchBracket]);

  // Derive Division/Weight options from TW records (fallback-safe, typed)
  type TWRecord = {
    division?: string | null;
    weight_class?: string | null;
    user?: { division?: string | null; weight_class?: string | null } | null;
  };

  const divisionOptions = useMemo(() => {
    const vals = new Set<string>();
    const tws = (tournament?.tournamentWrestlers ?? []) as unknown as TWRecord[];
    tws.forEach((tw) => {
      const div = tw.division ?? tw.user?.division ?? null;
      if (div) vals.add(div);
    });
    return Array.from(vals).sort();
  }, [tournament]);

  const weightOptions = useMemo(() => {
    const vals = new Set<string>();
    const tws = (tournament?.tournamentWrestlers ?? []) as unknown as TWRecord[];
    tws.forEach((tw) => {
      const wc = tw.weight_class ?? tw.user?.weight_class ?? null;
      if (wc != null) vals.add(String(wc));
    });
    return Array.from(vals).sort((a, b) => Number(a) - Number(b));
  }, [tournament]);

  // Receive the builder payload from the form (we keep it so user can click "Generate")
  const handleBuild = useCallback((payload: BracketPayload) => {
    setLastPayload(payload);
  }, []);

  // Generate using last payload (scoped by Division/Weight if provided)
  const handleGenerateFromBuilder = useCallback(async () => {
    if (!tournamentId) return;
    setBuilding(true);
    try {
      const divs = lastPayload?.options.divisionFilters ?? [];
      const wts  = lastPayload?.options.weightFilters ?? [];

      // If no filters picked, generate everything in one shot
      if (divs.length === 0 && wts.length === 0) {
        await generateBrackets(tournamentId);
      } else if (divs.length && wts.length) {
        // Cartesian: each Division x each Weight
        for (const division of divs) {
          for (const weight_class of wts) {
            await generateBrackets(tournamentId, { division, weight_class });
          }
        }
      } else if (divs.length) {
        for (const division of divs) {
          await generateBrackets(tournamentId, { division });
        }
      } else if (wts.length) {
        for (const weight_class of wts) {
          await generateBrackets(tournamentId, { weight_class });
        }
      }

      await fetchBracket(tournamentId);
    } catch (err) {
      console.error('Generate (from builder) failed', err);
    } finally {
      setBuilding(false);
    }
  }, [tournamentId, lastPayload, fetchBracket]);

  // Convenience: generate everything ignoring builder filters
  const handleGenerateAll = useCallback(async () => {
    if (!tournamentId) return;
    setBuilding(true);
    try {
      await generateBrackets(tournamentId);
      await fetchBracket(tournamentId);
    } catch (err) {
      console.error('Generate all failed', err);
    } finally {
      setBuilding(false);
    }
  }, [tournamentId, fetchBracket]);

  const handleRefresh = useCallback(async () => {
    await fetchBracket(tournamentId);
  }, [fetchBracket, tournamentId]);

  const handleClearClient = useCallback(() => {
    if (typeof window !== 'undefined') {
      if (window.confirm('Clear bracket from this page? (Does not delete on the server)')) {
        clearMatches();
      }
    }
  }, [clearMatches]);

  if (!tournament) {
    return (
      <SectionWrapper>
        <PageHeader title="Brackets" />
        <LoadingSpinner />
      </SectionWrapper>
    );
  }

  return (
    <SectionWrapper>
      <PageHeader title={`Brackets · ${tournament.name}`} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left: Builder / Setup */}
        <div>
          <BracketSetupForm
            tournamentId={tournamentId}
            defaultGender="Mixed"
            initialDivisions={divisionOptions}
            initialWeights={weightOptions}
            onBuild={handleBuild}
          />

          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={handleGenerateFromBuilder} disabled={building}>
              {building ? 'Generating…' : 'Generate (from Builder)'}
            </Button>
            <Button variant="secondary" onClick={handleGenerateAll} disabled={building}>
              {building ? 'Generating…' : 'Generate All'}
            </Button>
            <Button variant="outline" onClick={handleRefresh} disabled={loading}>
              Refresh
            </Button>
            <Button variant="danger" onClick={handleClearClient} disabled={loading || !matches.length}>
              Clear (client)
            </Button>
          </div>
        </div>

        {/* Right: Live View / Preview */}
        <div>
          {loading ? (
            <LoadingSpinner />
          ) : (
            <BracketLiveView matches={matches as Match[]} />
          )}
        </div>
      </div>
    </SectionWrapper>
  );
}
