// web/src/components/match/MatView.tsx
'use client';

import React, { useState } from 'react';
import { Match } from '@/types/Match';
import MatchTimer from './MatchTimer';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';

interface MatViewProps {
  match: Match;
  onTap?: (matchId: number) => void;
  onPin?: (matchId: number) => void;
}

export default function MatView({ match, onTap, onPin }: MatViewProps) {
  const [matchStatus, setMatchStatus] = useState<'not_started' | 'in_progress' | 'completed'>('not_started');
  const [timeElapsed, setTimeElapsed] = useState(0);

  const handleStart = () => setMatchStatus('in_progress');
  const handleComplete = () => setMatchStatus('completed');

  return (
    <Card title={`Mat #${match.matNumber} – Round ${match.round}`} className="w-full max-w-2xl mx-auto">
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="p-2 border rounded">
          <p className="font-bold">{match.competitor1?.full_name ?? 'Red'}</p>
          <p className="text-sm text-gray-500">{match.competitor1?.team?.name}</p>
        </div>
        <div className="p-2 border rounded">
          <p className="font-bold">{match.competitor2?.full_name ?? 'Green'}</p>
          <p className="text-sm text-gray-500">{match.competitor2?.team?.name}</p>
        </div>
      </div>

      <div className="mb-4 text-center">
        <MatchTimer
          duration={180} // 3 minutes
          onTimeChange={setTimeElapsed}
          onComplete={handleComplete}
        />
        <p className="text-xs text-gray-500 mt-1">Time: {timeElapsed}s</p>
      </div>

      <div className="flex justify-center gap-4">
        <Button onClick={handleStart} disabled={matchStatus !== 'not_started'}>
          Start Match
        </Button>
        <Button variant="success" onClick={() => onTap?.(match.id)} disabled={matchStatus !== 'in_progress'}>
          Tap
        </Button>
        <Button variant="danger" onClick={() => onPin?.(match.id)} disabled={matchStatus !== 'in_progress'}>
          Pin
        </Button>
      </div>

      <p className="mt-4 text-center text-sm text-zinc-600">
        Match Status: <strong>{matchStatus.replace('_', ' ')}</strong>
      </p>
    </Card>
  );
}
