'use client';

import React, { useMemo, useState } from 'react';
import Card from '@/components/ui/Card';
import TextInput from '@/components/ui/TextInput';
import type { Match } from '@/types/Match';

type Props = {
  matches: Match[];
  className?: string;
  onOpenMatch?: (matchId: number) => void;
};

// Minimal shape we need from a competitor object
type CompetitorLite = {
  id?: number;
  userId?: number;
  full_name?: string;
  team?: { name?: string | null } | null;
  school?: { name?: string | null } | null;
  division?: string | null;
  weight_class?: string | number | null;
};

// Safe normalizer (no `any`)
function asCompetitorLite(input: unknown): CompetitorLite {
  if (!input || typeof input !== 'object') return {};
  const o = input as Record<string, unknown>;

  const num = (v: unknown) => (typeof v === 'number' ? v : undefined);
  const str = (v: unknown) => (typeof v === 'string' ? v : undefined);
  const obj = (v: unknown) =>
    v && typeof v === 'object' ? (v as Record<string, unknown>) : null;

  const team = obj(o.team);
  const school = obj(o.school);

  const weight =
    typeof o.weight_class === 'number' || typeof o.weight_class === 'string'
      ? (o.weight_class as number | string)
      : null;

  return {
    id: num(o.id),
    userId: num(o.userId),
    full_name: str(o.full_name),
    team: team ? { name: str(team.name) ?? null } : null,
    school: school ? { name: str(school.name) ?? null } : null,
    division: str(o.division) ?? null,
    weight_class: weight,
  };
}

// ---- type guards (no `any`) ----
type HasDivision = { division?: string | null };
const hasDivisionProp = (x: unknown): x is HasDivision =>
  typeof x === 'object' && x !== null && 'division' in x;

type HasWeight = { weight_class?: string | number | null };
const hasWeightProp = (x: unknown): x is HasWeight =>
  typeof x === 'object' && x !== null && 'weight_class' in x;

// ---- helpers (no `any`) ----
function getDivision(match: Match): string {
  if (hasDivisionProp(match)) {
    const d = match.division;
    if (typeof d === 'string' && d) return d;
  }
  const c1 = asCompetitorLite((match as { competitor1?: unknown }).competitor1);
  const c2 = asCompetitorLite((match as { competitor2?: unknown }).competitor2);
  return c1.division ?? c2.division ?? 'Unknown';
}

function getWeight(match: Match): string {
  if (hasWeightProp(match)) {
    const w = match.weight_class;
    if (typeof w === 'string' || typeof w === 'number') return String(w);
  }
  const c1 = asCompetitorLite((match as { competitor1?: unknown }).competitor1);
  const c2 = asCompetitorLite((match as { competitor2?: unknown }).competitor2);
  return String(c1.weight_class ?? c2.weight_class ?? 'Open');
}

function labelForStatus(status?: string | null) {
  const s = (status ?? '').toLowerCase();
  if (s.includes('progress')) return 'In Progress';
  if (s.includes('complete') || s === 'done') return 'Complete';
  if (s.includes('scheduled') || s === '' || s === 'pending') return 'Scheduled';
  return status ?? '—';
}

export default function BracketLiveView({
  matches,
  className = '',
  onOpenMatch,
}: Props) {
  // ---------- Filter toolbar state ----------
  const [division, setDivision] = useState<string>('All');
  const [weight, setWeight] = useState<string>('All');
  const [mat, setMat] = useState<string>('All');
  const [q, setQ] = useState<string>('');

  // Distinct filter options (sorted)
  const divisions = useMemo(() => {
    const s = new Set<string>();
    matches.forEach((m) => s.add(getDivision(m)));
    return ['All', ...Array.from(s).sort((a, b) => a.localeCompare(b))];
  }, [matches]);

  const weights = useMemo(() => {
    const s = new Set<string>();
    matches.forEach((m) => s.add(getWeight(m)));
    const rest = Array.from(s).sort((a, b) => {
      const na = Number(a);
      const nb = Number(b);
      if (Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
      return a.localeCompare(b);
    });
    return ['All', ...rest];
  }, [matches]);

  const mats = useMemo(() => {
    const s = new Set<number>();
    matches.forEach((m) => {
      if (typeof m.matNumber === 'number') s.add(m.matNumber);
    });
    return ['All', ...Array.from(s).sort((a, b) => a - b).map(String)];
  }, [matches]);

  // ---------- Filtering ----------
  const filtered = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return matches.filter((m) => {
      if (division !== 'All' && getDivision(m) !== division) return false;
      if (weight !== 'All' && getWeight(m) !== weight) return false;
      if (mat !== 'All' && String(m.matNumber ?? '') !== mat) return false;

      if (!ql) return true;

      const red = asCompetitorLite((m as unknown as { competitor1?: unknown }).competitor1);
      const grn = asCompetitorLite((m as unknown as { competitor2?: unknown }).competitor2);

      const t1 = red.team?.name ?? red.school?.name ?? '';
      const t2 = grn.team?.name ?? grn.school?.name ?? '';

      return (
        (red.full_name ?? '').toLowerCase().includes(ql) ||
        (grn.full_name ?? '').toLowerCase().includes(ql) ||
        t1.toLowerCase().includes(ql) ||
        t2.toLowerCase().includes(ql)
      );
    });
  }, [matches, division, weight, mat, q]);

  // ---------- Group by round ----------
  const rounds = useMemo(() => {
    const byRound = new Map<number, Match[]>();
    filtered.forEach((m) => {
      const r = typeof m.round === 'number' ? m.round : 1;
      const list = byRound.get(r) ?? [];
      list.push(m);
      byRound.set(r, list);
    });

    return Array.from(byRound.entries())
      .sort(([a], [b]) => a - b)
      .map(([roundNum, list]) => ({
        roundNum,
        items: list.sort((a, b) => {
          const am = a.matNumber ?? 0;
          const bm = b.matNumber ?? 0;
          if (am !== bm) return am - bm;
          return (a.id ?? 0) - (b.id ?? 0);
        }),
      }));
  }, [filtered]);

  return (
    <Card title="Bracket View" className={`space-y-4 ${className}`}>
      {/* Toolbar */}
      <div className="grid gap-3 md:grid-cols-4">
        <div className="flex flex-col">
          <label className="text-sm mb-1">Division</label>
          <select
            className="rounded-md border border-zinc-700 bg-transparent p-2 text-sm"
            value={division}
            onChange={(e) => setDivision(e.target.value)}
          >
            {divisions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col">
          <label className="text-sm mb-1">Weight</label>
          <select
            className="rounded-md border border-zinc-700 bg-transparent p-2 text-sm"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          >
            {weights.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col">
          <label className="text-sm mb-1">Mat</label>
          <select
            className="rounded-md border border-zinc-700 bg-transparent p-2 text-sm"
            value={mat}
            onChange={(e) => setMat(e.target.value)}
          >
            {mats.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <TextInput
            label="Search"
            placeholder="Name, team, school…"
            value={q}
            onChange={setQ}
            className="mb-0"
          />
        </div>
      </div>

      {/* Empty state */}
      {filtered.length === 0 && (
        <p className="text-sm text-zinc-400">No matches with current filters.</p>
      )}

      {/* Rounds */}
      <div className="space-y-6">
        {rounds.map(({ roundNum, items }) => (
          <div key={roundNum} className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-200">
                {roundNum === 1 ? 'Round 1' : `Round ${roundNum}`}
              </h3>
              <div className="text-xs text-zinc-400">
                {division !== 'All' && <span className="mr-3">Div: {division}</span>}
                {weight !== 'All' && <span>Wt: {weight}</span>}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((m, idx) => {
                const red = asCompetitorLite(
                  (m as unknown as { competitor1?: unknown }).competitor1
                );
                const grn = asCompetitorLite(
                  (m as unknown as { competitor2?: unknown }).competitor2
                );

                const isComplete = typeof m.winnerId === 'number';
                const winnerIsRed =
                  isComplete && m.winnerId === (red.id ?? red.userId);
                const winnerIsGreen =
                  isComplete && m.winnerId === (grn.id ?? grn.userId);

                return (
                  <div
                    key={m.id ?? `${roundNum}-${idx}`}
                    className="relative rounded-xl border border-zinc-700 bg-zinc-800 p-3 text-sm hover:shadow transition cursor-pointer"
                    onClick={() => onOpenMatch?.(m.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && onOpenMatch?.(m.id)}
                    aria-label={`Match ${m.id}`}
                  >
                    <div className="mb-1 flex items-center justify-between text-xs text-zinc-400">
                      <span>Mat {m.matNumber ?? '—'}</span>
                      <span>{labelForStatus(m.status as string)}</span>
                    </div>

                    <div className="flex items-start justify-between gap-3">
                      {/* Red */}
                      <div className="flex-1">
                        <div
                          className={`font-medium ${
                            winnerIsRed ? 'text-green-400' : 'text-zinc-100'
                          }`}
                        >
                          {red.full_name ?? `#${m.competitor1Id}`}
                          {winnerIsRed && ' ✅'}
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          {red.team?.name || red.school?.name || '—'}
                        </div>
                        <div className="mt-1 text-sm">
                          {m.scoreCompetitor1 ?? 0}
                        </div>
                      </div>

                      <div className="px-2 pt-5 text-[11px] text-zinc-500">vs</div>

                      {/* Green */}
                      <div className="flex-1 text-right">
                        <div
                          className={`font-medium ${
                            winnerIsGreen ? 'text-green-400' : 'text-zinc-100'
                          }`}
                        >
                          {grn.full_name ?? `#${m.competitor2Id}`}
                          {winnerIsGreen && ' ✅'}
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          {grn.team?.name || grn.school?.name || '—'}
                        </div>
                        <div className="mt-1 text-sm">
                          {m.scoreCompetitor2 ?? 0}
                        </div>
                      </div>
                    </div>

                    {isComplete && (
                      <div className="mt-2 text-[11px] text-center text-zinc-400">
                        Win by {m.win_method ?? 'Decision'}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
