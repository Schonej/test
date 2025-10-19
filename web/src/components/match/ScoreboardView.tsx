// File: web/src/components/match/ScoreboardView.tsx
'use client';

import React from 'react';
import type { Match } from '@/types/Match';

interface ScoreboardViewProps {
  match: Match;
}

export default function ScoreboardView({ match }: ScoreboardViewProps) {
  return (
    <div className="bg-white dark:bg-zinc-900 text-center p-4 rounded shadow w-full max-w-3xl mx-auto">
      <h2 className="text-lg font-semibold mb-4">🏆 Match Scoreboard</h2>

      <div className="grid grid-cols-2 gap-4">
        {/* Competitor 1 */}
        <div className="p-4 border rounded bg-blue-100 dark:bg-blue-900">
          <h3 className="text-xl font-bold text-blue-800 dark:text-white">
            {match.competitor1?.full_name || 'TBD'}
          </h3>
          <p className="text-2xl font-bold text-blue-800 dark:text-blue-300">
            {match.scoreCompetitor1 ?? 0}
          </p>
        </div>

        {/* Competitor 2 */}
        <div className="p-4 border rounded bg-red-100 dark:bg-red-900">
          <h3 className="text-xl font-bold text-red-800 dark:text-white">
            {match.competitor2?.full_name || 'TBD'}
          </h3>
          <p className="text-2xl font-bold text-red-800 dark:text-red-300">
            {match.scoreCompetitor2 ?? 0}
          </p>
        </div>
      </div>

      <div className="mt-6 text-sm text-gray-600 dark:text-gray-300">
        <p>Status: <strong>{match.status || 'Pending'}</strong></p>
        {match.round && <p>Round: {match.round}</p>}
        {match.matNumber && <p>Mat: {match.matNumber}</p>}
      </div>
    </div>
  );
}
