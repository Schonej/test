'use client';

import React from 'react';
import { Match } from '@/types/Match';
import MatchCard from './MatchCard';

interface MatchListProps {
  matches: Match[];
  onMatchClick?: (match: Match) => void;
  className?: string;
  emptyMessage?: string;
}

export default function MatchList({
  matches,
  onMatchClick,
  className = '',
  emptyMessage = 'No matches available.',
}: MatchListProps) {
  if (!matches || matches.length === 0) {
    return <p className="text-gray-500 italic">{emptyMessage}</p>;
  }

  return (
    <div className={`grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${className}`}>
      {matches.map((match) => (
        <div
          key={match.id}
          role="button"
          tabIndex={0}
          onClick={() => onMatchClick?.(match)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onMatchClick?.(match);
          }}
          className="cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
        >
          <MatchCard match={match} />
        </div>
      ))}
    </div>
  );
}
