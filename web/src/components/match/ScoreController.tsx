// File: web/src/components/match/ScoreController.tsx
'use client';

import React, { useMemo, useState } from 'react';

export interface ScoreControllerProps {
  matchId: string;
  onUpdate: (
    matchId: string,
    color: 'red' | 'green',
    delta: number,
    eventKey: string
  ) => void;

  redLabel?: string;
  greenLabel?: string;
  redScore?: number;
  greenScore?: number;

  disabled?: boolean;

  onPin?: (color: 'red' | 'green') => void;
  onForfeit?: (color: 'red' | 'green') => void;
}

type Corner = 'red' | 'green';
type LastActionKind = 'core' | 'nearfall' | 'penalty' | 'stalling' | 'special';

type LastActionData = {
  delta: number;
  eventKey: string;
  kind: LastActionKind;
};

const CORE_ACTIONS: Array<{ key: string; label: string; delta: number }> = [
  { key: 'takedown', label: 'Takedown', delta: 3 },
  { key: 'reversal', label: 'Reversal', delta: 2 },
  { key: 'escape', label: 'Escape', delta: 1 },
];

const NEAR_FALL: Array<{ key: string; label: string; delta: number }> = [
  { key: 'nearfall2', label: 'Near Fall 2', delta: 2 },
  { key: 'nearfall3', label: 'Near Fall 3', delta: 3 },
  { key: 'nearfall4', label: 'Near Fall 4', delta: 4 },
];

const PENALTY_STEPS = [1, 1, 2, 2, 0] as const;   // penalty1..penalty5
const STALLING_STEPS = [0, 1, 1, 2, 2, 0] as const; // stall1..stall6

export default function ScoreController({
  matchId,
  onUpdate,
  redLabel,
  greenLabel,
  redScore,
  greenScore,
  disabled = false,
  onPin,
  onForfeit,
}: ScoreControllerProps) {
  const [penaltyStep, setPenaltyStep] = useState<Record<Corner, number>>({
    red: 0,
    green: 0,
  });
  const [stallStep, setStallStep] = useState<Record<Corner, number>>({
    red: 0,
    green: 0,
  });

  const [lastAction, setLastAction] = useState<Record<Corner, LastActionData | null>>({
    red: null,
    green: null,
  });

  const canUndo = useMemo(
    () => ({ red: lastAction.red !== null, green: lastAction.green !== null }),
    [lastAction]
  );

  const apply = (
    color: Corner,
    delta: number,
    eventKey: string,
    kind: LastActionKind
  ) => {
    if (disabled) return;
    onUpdate(matchId, color, delta, eventKey);
    setLastAction((prev) => ({ ...prev, [color]: { delta, eventKey, kind } }));
  };

  const applyPenalty = (color: Corner) => {
    const idx = penaltyStep[color];
    const clampedIdx = Math.min(idx, PENALTY_STEPS.length - 1);
    const delta = PENALTY_STEPS[clampedIdx];
    const eventKey = `penalty${clampedIdx + 1}`;
    apply(color, delta, eventKey, 'penalty');
    setPenaltyStep((prev) => ({
      ...prev,
      [color]: Math.min(clampedIdx + 1, PENALTY_STEPS.length - 1),
    }));
  };

  const applyStalling = (color: Corner) => {
    const idx = stallStep[color];
    const clampedIdx = Math.min(idx, STALLING_STEPS.length - 1);
    const delta = STALLING_STEPS[clampedIdx];
    const eventKey = `stall${clampedIdx + 1}`;
    apply(color, delta, eventKey, 'stalling');
    setStallStep((prev) => ({
      ...prev,
      [color]: Math.min(clampedIdx + 1, STALLING_STEPS.length - 1),
    }));
  };

  const handleUndo = (color: Corner) => {
    const action = lastAction[color];
    if (!action || disabled) return;

    if (action.delta !== 0) {
      onUpdate(matchId, color, -action.delta, `undo:${action.eventKey}`);
    }

    if (action.kind === 'penalty') {
      setPenaltyStep((prev) => ({ ...prev, [color]: Math.max(prev[color] - 1, 0) }));
    } else if (action.kind === 'stalling') {
      setStallStep((prev) => ({ ...prev, [color]: Math.max(prev[color] - 1, 0) }));
    }

    setLastAction((prev) => ({ ...prev, [color]: null }));
  };

  const handlePin = (color: Corner) => {
    if (disabled) return;
    onUpdate(matchId, color, 0, 'pin');
    onPin?.(color);
  };

  const handleForfeit = (color: Corner) => {
    if (disabled) return;
    onUpdate(matchId, color, 0, 'forfeit');
    onForfeit?.(color);
  };

  const ColumnHeader = ({
    color,
    label,
    score,
  }: {
    color: Corner;
    label?: string;
    score?: number;
  }) => (
    <div className="flex items-center justify-between mb-2">
      <div>
        <div
          className={`text-sm font-semibold ${
            color === 'red' ? 'text-red-500' : 'text-green-500'
          }`}
        >
          {color === 'red' ? 'Red Corner' : 'Green Corner'}
        </div>
        {label && (
          <div className="text-xs text-zinc-400 truncate max-w-[14rem]">
            {label}
          </div>
        )}
      </div>
      <div className="text-lg font-bold tabular-nums">
        {typeof score === 'number' ? score : '—'}
      </div>
    </div>
  );

  const Group = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="mb-3">
      <div className="text-[11px] uppercase tracking-wide text-zinc-400 mb-1">{title}</div>
      <div className="grid grid-cols-2 gap-2">{children}</div>
    </div>
  );

  const ActionButton = ({
    onClick,
    children,
    tone,
  }: {
    onClick: () => void;
    children: React.ReactNode;
    tone?: 'primary' | 'danger' | 'neutral';
  }) => {
    const base =
      'w-full py-2 rounded-lg border text-sm font-medium transition focus:outline-none focus:ring-2';
    const styles =
      tone === 'danger'
        ? 'border-red-600 text-red-100 bg-red-600/10 hover:bg-red-600/20 focus:ring-red-600'
        : tone === 'primary'
        ? 'border-blue-600 text-blue-100 bg-blue-600/10 hover:bg-blue-600/20 focus:ring-blue-600'
        : 'border-zinc-600 text-zinc-100 hover:bg-zinc-800 focus:ring-zinc-600';

    return (
      <button
        type="button"
        className={`${base} ${styles} disabled:opacity-50 disabled:cursor-not-allowed`}
        onClick={onClick}
        disabled={disabled}
      >
        {children}
      </button>
    );
  };

  const ProgressBadge = ({ label }: { label: string }) => (
    <span className="ml-2 inline-flex items-center rounded-full bg-zinc-700 px-2 py-0.5 text-[10px] text-zinc-200">
      {label}
    </span>
  );

  const CornerColumn = ({
    color,
    label,
    score,
  }: {
    color: Corner;
    label?: string;
    score?: number;
  }) => {
    const pIdx = penaltyStep[color];
    const sIdx = stallStep[color];

    return (
      <div className="rounded-xl border border-zinc-700 p-3 bg-zinc-900/40">
        <ColumnHeader color={color} label={label} score={score} />

        <Group title="Core Actions">
          {CORE_ACTIONS.map((a) => (
            <ActionButton
              key={a.key}
              onClick={() => apply(color, a.delta, a.key, 'core')}
              tone="primary"
            >
              {a.label} <span className="opacity-80">+{a.delta}</span>
            </ActionButton>
          ))}
        </Group>

        <Group title="Near-Fall">
          {NEAR_FALL.map((a) => (
            <ActionButton
              key={a.key}
              onClick={() => apply(color, a.delta, a.key, 'nearfall')}
            >
              {a.label} <span className="opacity-80">+{a.delta}</span>
            </ActionButton>
          ))}
        </Group>

        <Group title="Infractions">
          <ActionButton onClick={() => applyPenalty(color)}>
            Penalty
            <ProgressBadge label={`P${Math.min(pIdx + 1, PENALTY_STEPS.length)}`} />
          </ActionButton>
          <ActionButton onClick={() => applyStalling(color)}>
            Stalling
            <ProgressBadge label={`S${Math.min(sIdx + 1, STALLING_STEPS.length)}`} />
          </ActionButton>
        </Group>

        <div className="grid grid-cols-2 gap-2 mt-2">
          <ActionButton onClick={() => handlePin(color)} tone="danger">
            Pin
          </ActionButton>
          <ActionButton onClick={() => handleForfeit(color)} tone="danger">
            Forfeit
          </ActionButton>
        </div>

        <div className="mt-3">
          <button
            type="button"
            onClick={() => handleUndo(color)}
            disabled={!canUndo[color] || disabled}
            className="w-full text-xs rounded-md border border-zinc-600 px-2 py-1 text-zinc-200 hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Undo Last
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <CornerColumn color="red" label={redLabel} score={redScore} />
      <CornerColumn color="green" label={greenLabel} score={greenScore} />
    </div>
  );
}
