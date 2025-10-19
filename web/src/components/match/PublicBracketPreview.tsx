// web/src/components/match/PublicBracketPreview.tsx
'use client';

import React from 'react';
import type { Match } from '@/types/Match';
import Card from '@/components/ui/Card';

interface PublicBracketPreviewProps {
  matches: Match[];
  title?: string;
}

export default function PublicBracketPreview({ matches, title = 'Bracket Preview' }: PublicBracketPreviewProps) {
  const sortedMatches = [...matches].sort((a, b) => (a.round || 0) - (b.round || 0));

  return (
    <Card title={title} className="mt-4">
      <div className="grid gap-4">
        {sortedMatches.length === 0 ? (
          <p className="text-gray-500 text-sm">No matches available.</p>
        ) : (
          sortedMatches.map((match) => (
            <div
              key={match.id}
              className="border border-gray-200 dark:border-zinc-700 p-3 rounded shadow-sm bg-gray-50 dark:bg-zinc-900"
            >
              <div className="text-xs text-gray-500 mb-1">
                Round {match.round || '-'} • Mat {match.matNumber || '-'}
              </div>
              <div className="font-medium text-sm">
                {match.competitor1?.full_name || 'TBD'} vs {match.competitor2?.full_name || 'TBD'}
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
