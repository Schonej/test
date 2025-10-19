// web/src/components/brackets/BracketSetupForm.tsx
'use client';

import React, { useMemo, useState } from 'react';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import TextInput from '@/components/ui/TextInput';

type BracketStyle = 'single' | 'double' | 'round-robin' | 'pool';
type GenderGrouping = 'Boys' | 'Girls' | 'Mixed';

type SeedingWeights = {
  coachRank?: number;
  winLossRatio?: number;
  stateRank?: number;
};

type ManualSeedOrder = Record<string, number[]>; // key = "Division::Weight" -> [userId,...]

export interface BracketOptions {
  genderGrouping?: GenderGrouping;
  divisionFilters?: string[];
  weightFilters?: string[];
  manualSeedOrder?: ManualSeedOrder;
  seedingWeights?: SeedingWeights;
  avoidSameTeamMatchups?: boolean;
  includeConsolationMatches?: boolean;
  includePlacementMatches?: boolean;
  trueSecond?: boolean;
  numMats?: number;
  startTime?: string; // ISO string
  matchIntervalMinutes?: number;
  poolSize?: number;
  advancementCutoff?: number;
  useTiebreakers?: boolean;
  enablePools?: boolean; // for round-robin
}

export interface BracketPayload {
  style: BracketStyle;
  options: BracketOptions;
}

interface Props {
  tournamentId: number;
  defaultStyle?: BracketStyle;
  defaultGender?: GenderGrouping;
  initialDivisions?: string[];      // optional seed list to show as quick-add chips
  initialWeights?: string[];        // optional seed list to show as quick-add chips
  onBuild?: (payload: BracketPayload) => void;
  className?: string;
}

/**
 * BracketSetupForm
 * - Mirrors the “Bracket Setup” UI (style, gender, divisions/weights)
 * - Adds advanced options used by generators (mats, timing, seeding weights, etc.)
 * - Produces a payload compatible with POST /api/brackets/:id/generate
 */
export default function BracketSetupForm({
  tournamentId,
  defaultStyle = 'single',
  defaultGender = 'Mixed',
  initialDivisions = [],
  initialWeights = [],
  onBuild,
  className = '',
}: Props) {
  // ── Core choices ────────────────────────────────────────────────────────────
  const [style, setStyle] = useState<BracketStyle>(defaultStyle);
  const [genderGrouping, setGenderGrouping] = useState<GenderGrouping>(defaultGender);

  // Divisions & Weights (chips + add)
  const [divisions, setDivisions] = useState<string[]>([]);
  const [weights, setWeights] = useState<string[]>([]);
  const [divisionInput, setDivisionInput] = useState('');
  const [weightInput, setWeightInput] = useState('');

  // Manual seed per group (Division::Weight -> csv of userIds)
  const [manualSeedsRaw, setManualSeedsRaw] = useState<Record<string, string>>({});

  // Advanced scheduling / seeding
  const [numMats, setNumMats] = useState<number>(4);
  const [startTime, setStartTime] = useState<string>(''); // local datetime input -> ISO in payload
  const [matchIntervalMinutes, setMatchIntervalMinutes] = useState<number>(8);
  const [avoidSameTeamMatchups, setAvoidSameTeamMatchups] = useState<boolean>(true);

  // Style-specific
  const [poolSize, setPoolSize] = useState<number>(6);                 // pool/round-robin
  const [enablePools, setEnablePools] = useState<boolean>(true);       // round-robin
  const [advancementCutoff, setAdvancementCutoff] = useState<number>(2);
  const [includePlacementMatches, setIncludePlacementMatches] = useState<boolean>(true);
  const [includeConsolationMatches, setIncludeConsolationMatches] = useState<boolean>(false);
  const [trueSecond, setTrueSecond] = useState<boolean>(false);
  const [useTiebreakers, setUseTiebreakers] = useState<boolean>(true);

  // Seeding weights
  const [coachRankW, setCoachRankW] = useState<number>(1);
  const [winLossW, setWinLossW] = useState<number>(1);
  const [stateRankW, setStateRankW] = useState<number>(1);

  // ── Utility helpers ─────────────────────────────────────────────────────────
  const addDivision = () => {
    const v = divisionInput.trim();
    if (!v) return;
    setDivisions(prev => (prev.includes(v) ? prev : [...prev, v]));
    setDivisionInput('');
  };
  const addWeight = () => {
    const v = weightInput.trim();
    if (!v) return;
    setWeights(prev => (prev.includes(v) ? prev : [...prev, v]));
    setWeightInput('');
  };
  const removeDivision = (val: string) =>
    setDivisions(prev => prev.filter(d => d !== val));
  const removeWeight = (val: string) =>
    setWeights(prev => prev.filter(w => w !== val));

  const groupKeys = useMemo(() => {
    if (divisions.length === 0 && weights.length === 0) return [];
    const divs = divisions.length ? divisions : ['Any'];
    const wts  = weights.length ? weights : ['Open'];
    const keys: string[] = [];
    for (const d of divs) for (const w of wts) keys.push(`${d}::${w}`);
    return keys;
  }, [divisions, weights]);

  const parseManualSeeds = (): ManualSeedOrder => {
    const out: ManualSeedOrder = {};
    for (const key of Object.keys(manualSeedsRaw)) {
      const csv = manualSeedsRaw[key]?.trim();
      if (!csv) continue;
      const ids = csv
        .split(',')
        .map(s => Number(s.trim()))
        .filter(n => Number.isFinite(n) && n > 0);
      if (ids.length) out[key] = ids;
    }
    return out;
  };

  const localDateTimeToISO = (local: string) => {
    if (!local) return undefined;
    // local is like "2025-08-16T13:00"
    const dt = new Date(local);
    if (Number.isNaN(dt.getTime())) return undefined;
    return dt.toISOString();
  };

  const payload: BracketPayload = useMemo(() => {
    const options: BracketOptions = {
      genderGrouping,
      divisionFilters: divisions.length ? divisions : undefined,
      weightFilters: weights.length ? weights : undefined,
      manualSeedOrder: parseManualSeeds(),
      seedingWeights: {
        coachRank: coachRankW,
        winLossRatio: winLossW,
        stateRank: stateRankW,
      },
      avoidSameTeamMatchups,
      includeConsolationMatches,
      includePlacementMatches,
      trueSecond,
      numMats,
      startTime: localDateTimeToISO(startTime),
      matchIntervalMinutes,
      poolSize: style === 'pool' || style === 'round-robin' ? poolSize : undefined,
      advancementCutoff: style === 'pool' ? advancementCutoff : undefined,
      useTiebreakers: style === 'pool' ? useTiebreakers : undefined,
      enablePools: style === 'round-robin' ? enablePools : undefined,
    };

    // strip undefined keys for tidiness
    const cleanOptions = Object.fromEntries(
      Object.entries(options).filter(([, v]) => v !== undefined)
    ) as BracketOptions;

    return {
      style,
      options: cleanOptions,
    };
  }, [
    style,
    genderGrouping,
    divisions,
    weights,
    manualSeedsRaw,
    coachRankW,
    winLossW,
    stateRankW,
    avoidSameTeamMatchups,
    includeConsolationMatches,
    includePlacementMatches,
    trueSecond,
    numMats,
    startTime,
    matchIntervalMinutes,
    poolSize,
    advancementCutoff,
    useTiebreakers,
    enablePools,
  ]);

  const handleBuild = () => {
    // Just emit for now; wiring to API happens in the page wrapper
    onBuild?.(payload);
    // Also print so devs can quickly copy the JSON
    // eslint-disable-next-line no-console
    console.log('Bracket payload for tournament', tournamentId, payload);
  };

  // ── UI blocks ───────────────────────────────────────────────────────────────
  const StyleToggle = () => (
    <div className="flex flex-wrap gap-2">
      {(['single', 'double', 'round-robin', 'pool'] as BracketStyle[]).map(s => (
        <button
          key={s}
          type="button"
          onClick={() => setStyle(s)}
          className={`px-4 py-2 rounded-lg border ${
            style === s
              ? 'bg-blue-600 text-white border-blue-600'
              : 'bg-transparent text-blue-600 border-blue-600 hover:bg-blue-50 dark:hover:bg-zinc-800'
          }`}
        >
          {s === 'single' ? 'Single Elimination'
            : s === 'double' ? 'Double Elimination'
            : s === 'round-robin' ? 'Round Robin'
            : 'Pool Play'}
        </button>
      ))}
    </div>
  );

  const GenderToggle = () => (
    <div className="flex gap-2">
      {(['Boys', 'Girls', 'Mixed'] as GenderGrouping[]).map(g => (
        <button
          key={g}
          type="button"
          onClick={() => setGenderGrouping(g)}
          className={`px-4 py-2 rounded-lg border ${
            genderGrouping === g
              ? 'bg-blue-600 text-white border-blue-600'
              : 'bg-transparent text-blue-600 border-blue-600 hover:bg-blue-50 dark:hover:bg-zinc-800'
          }`}
        >
          {g}
        </button>
      ))}
    </div>
  );

  const Chip = ({ label, onRemove }: { label: string; onRemove: () => void }) => (
    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-800 text-zinc-100 text-sm">
      {label}
      <button
        type="button"
        className="text-zinc-400 hover:text-white"
        aria-label={`Remove ${label}`}
        onClick={onRemove}
      >
        ×
      </button>
    </span>
  );

  return (
    <Card title="New Bracket Setup" className={`space-y-6 ${className}`}>
      {/* Style */}
      <div className="space-y-2">
        <h3 className="font-semibold">Bracket Style</h3>
        <StyleToggle />
      </div>

      {/* Gender */}
      <div className="space-y-2">
        <h3 className="font-semibold">Gender Grouping</h3>
        <GenderToggle />
      </div>

      {/* Divisions */}
      <div className="space-y-3">
        <h3 className="font-semibold">Division</h3>
        {/* quick-add chips from initialDivisions */}
        {initialDivisions.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {initialDivisions.map(d => (
              <button
                key={d}
                type="button"
                onClick={() => setDivisions(prev => (prev.includes(d) ? prev : [...prev, d]))}
                className="px-3 py-1 rounded-full border border-zinc-500 text-sm text-zinc-200 hover:bg-zinc-800"
              >
                + {d}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-end gap-2">
          <TextInput
            label="Add Division"
            placeholder="e.g. 12U, 14U, Varsity"
            value={divisionInput}
            onChange={setDivisionInput}
            className="max-w-xs"
          />
          <Button onClick={addDivision}>Add</Button>
        </div>

        {divisions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {divisions.map(d => (
              <Chip key={d} label={d} onRemove={() => removeDivision(d)} />
            ))}
          </div>
        )}
      </div>

      {/* Weights */}
      <div className="space-y-3">
        <h3 className="font-semibold">Weight Classes</h3>

        {initialWeights.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {initialWeights.map(w => (
              <button
                key={w}
                type="button"
                onClick={() => setWeights(prev => (prev.includes(w) ? prev : [...prev, w]))}
                className="px-3 py-1 rounded-full border border-zinc-500 text-sm text-zinc-200 hover:bg-zinc-800"
              >
                + {w}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-end gap-2">
          <TextInput
            label="Add Weight"
            placeholder="e.g. 90, 100, 110"
            value={weightInput}
            onChange={setWeightInput}
            className="max-w-xs"
          />
          <Button onClick={addWeight}>Add</Button>
        </div>

        {weights.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {weights.map(w => (
              <Chip key={w} label={w} onRemove={() => removeWeight(w)} />
            ))}
          </div>
        )}
      </div>

      {/* Manual Seeds */}
      <div className="space-y-2">
        <h3 className="font-semibold">Manual Seeding (optional)</h3>
        <p className="text-sm text-zinc-400">
          For each group, paste a comma-separated list of wrestler <em>user IDs</em> in the desired seed order.
          Leave blank to use composite seeding.
        </p>

        {groupKeys.length === 0 ? (
          <p className="text-sm text-zinc-500">Add at least one Division or Weight to configure manual seeds.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {groupKeys.map(key => (
              <div key={key} className="space-y-1">
                <label className="text-sm font-medium">{key}</label>
                <textarea
                  rows={2}
                  className="w-full rounded-md border border-zinc-600 bg-transparent p-2 text-sm"
                  placeholder="e.g. 45,12,77,88"
                  value={manualSeedsRaw[key] || ''}
                  onChange={(e) =>
                    setManualSeedsRaw(prev => ({ ...prev, [key]: e.target.value }))
                  }
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Scheduling & Seeding */}
      <Card title="Advanced Options" className="space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <TextInput
            label="Number of Mats"
            type="number"
            min={1}
            value={numMats.toString()}
            onChange={(v) => setNumMats(Number(v) || 1)}
          />
          <div className="flex flex-col">
            <label className="text-sm font-medium mb-1">Start Time</label>
            <input
              type="datetime-local"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="rounded-md border border-zinc-700 bg-transparent p-2 text-sm"
            />
          </div>
          <TextInput
            label="Match Interval (min)"
            type="number"
            min={1}
            value={matchIntervalMinutes.toString()}
            onChange={(v) => setMatchIntervalMinutes(Number(v) || 1)}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <TextInput
            label="Seeding Weight: Coach Rank"
            type="number"
            min={0}
            step={0.1}
            value={coachRankW.toString()}
            onChange={(v) => setCoachRankW(Number(v) || 0)}
          />
          <TextInput
            label="Seeding Weight: Win/Loss Ratio"
            type="number"
            min={0}
            step={0.1}
            value={winLossW.toString()}
            onChange={(v) => setWinLossW(Number(v) || 0)}
          />
          <TextInput
            label="Seeding Weight: State Rank"
            type="number"
            min={0}
            step={0.1}
            value={stateRankW.toString()}
            onChange={(v) => setStateRankW(Number(v) || 0)}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={avoidSameTeamMatchups}
              onChange={(e) => setAvoidSameTeamMatchups(e.target.checked)}
            />
            Avoid same-team matchups in Round 1
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={includeConsolationMatches}
              onChange={(e) => setIncludeConsolationMatches(e.target.checked)}
            />
            Include consolation (3rd–5th) matches
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={includePlacementMatches}
              onChange={(e) => setIncludePlacementMatches(e.target.checked)}
            />
            Include placement/finals (where applicable)
          </label>
        </div>

        {/* Style-specific toggles */}
        {style === 'pool' && (
          <div className="grid gap-4 md:grid-cols-3">
            <TextInput
              label="Pool Size"
              type="number"
              min={3}
              value={poolSize.toString()}
              onChange={(v) => setPoolSize(Number(v) || 6)}
            />
            <TextInput
              label="Advance Top N per Pool"
              type="number"
              min={1}
              value={advancementCutoff.toString()}
              onChange={(v) => setAdvancementCutoff(Number(v) || 2)}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={trueSecond}
                onChange={(e) => setTrueSecond(e.target.checked)}
              />
              Enable True Second
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={useTiebreakers}
                onChange={(e) => setUseTiebreakers(e.target.checked)}
              />
              Pool rankings use tiebreakers
            </label>
          </div>
        )}

        {style === 'round-robin' && (
          <div className="grid gap-4 md:grid-cols-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={enablePools}
                onChange={(e) => setEnablePools(e.target.checked)}
              />
              Use pools when large (auto round-robin otherwise)
            </label>
            <TextInput
              label="Pool Size (if pools enabled)"
              type="number"
              min={3}
              value={poolSize.toString()}
              onChange={(v) => setPoolSize(Number(v) || 6)}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={trueSecond}
                onChange={(e) => setTrueSecond(e.target.checked)}
              />
              Enable True Second
            </label>
          </div>
        )}
      </Card>

      {/* Footer: build button + preview */}
      <div className="flex items-center justify-between">
        <div className="text-xs text-zinc-400">
          Tournament ID: <span className="font-mono">{tournamentId}</span>
        </div>
        <Button onClick={handleBuild} className="px-6">
          Build Payload
        </Button>
      </div>

      <details className="rounded-lg border border-zinc-700 p-3">
        <summary className="cursor-pointer text-sm text-zinc-300">Payload Preview</summary>
        <pre className="mt-2 overflow-x-auto rounded bg-zinc-900 p-3 text-xs">
{JSON.stringify(payload, null, 2)}
        </pre>
      </details>
    </Card>
  );
}
