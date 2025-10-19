// web/src/components/match/MatchCard.tsx
'use client';

import React from 'react';
import type { Match, Wrestler } from '@/types';

interface MatchCardProps {
  match: Match;
  wrestlerRed?: Wrestler;
  wrestlerGreen?: Wrestler;
  onClick?: () => void;
  className?: string;
}

function MatchCard({
  match,
  wrestlerRed,
  wrestlerGreen,
  onClick,
  className = '',
}: MatchCardProps) {
  const isCompleted = !!match.winnerId;
  const winnerIsRed = match.winnerId === wrestlerRed?.id;
  const winnerIsGreen = match.winnerId === wrestlerGreen?.id;

  return (
    <div
      className={`border rounded-lg p-4 shadow-sm hover:shadow-md transition cursor-pointer bg-white dark:bg-zinc-800 ${className}`}
      onClick={onClick}
    >
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-md font-semibold text-blue-600">
          Match #{match.id} · Mat {match.matNumber}
        </h3>
        <p className="text-sm text-gray-400">
          Round {match.round ?? '-'} · {match.division} · {match.weight_class ?? '?'} lbs
        </p>
      </div>

      <div className="flex justify-between items-center">
        {/* Red Corner */}
        <div className="flex-1">
          <p className={`font-semibold ${winnerIsRed ? 'text-green-600' : 'text-red-600'}`}>
            {match?.competitor1?.full_name ?? 'Red Corner'} {winnerIsRed && '✅'}
          </p>
          <p className="text-xs text-gray-500">
            {match?.competitor1?.team?.name || match?.competitor1?.school?.name || '—'}
          </p>
          <p className="text-sm text-gray-600">
            Score: {match.scoreCompetitor1 ?? '--'}
          </p>
        </div>

        <div className="text-center text-xs text-gray-500 px-2">vs</div>

        {/* Green Corner */}
        <div className="flex-1 text-right">
          <p className={`font-semibold ${winnerIsGreen ? 'text-green-600' : 'text-red-600'}`}>
            {match?.competitor2?.full_name ?? 'Green Corner'} {winnerIsGreen && '✅'}
          </p>
          <p className="text-xs text-gray-500">
            {match?.competitor2?.team?.name || match?.competitor2?.school?.name || '—'}
          </p>
          <p className="text-sm text-gray-600">
            Score: {match.scoreCompetitor2 ?? '--'}
          </p>
        </div>
      </div>

      {isCompleted && (
        <p className="text-xs mt-2 text-center text-gray-400 italic">
          Win by {match.win_method ?? 'decision'} · {match.durationMinutes} min
        </p>
      )}
    </div>
  );
}

function areEqual(prev: MatchCardProps, next: MatchCardProps) {
  return (
    prev.match.id === next.match.id &&
    prev.match.scoreCompetitor1 === next.match.scoreCompetitor1 &&
    prev.match.scoreCompetitor2 === next.match.scoreCompetitor2 &&
    prev.match.winnerId === next.match.winnerId
  );
}

export default React.memo(MatchCard, areEqual);
