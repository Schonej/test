// web/src/components/match/PublicMatchView.tsx
'use client';

import React from 'react';
import type { Match } from '@/types/Match';

import Card from '@/components/ui/Card';

interface PublicMatchViewProps {
  match: Match;
}

interface UserSummary {
  id: number;
  first_name?: string;
  last_name?: string;
  full_name?: string;
}

function getName(competitor: UserSummary | undefined, fallbackId: number): string {
  if (!competitor) return `#${fallbackId}`;
  return (
    competitor.full_name ??
    [competitor.first_name, competitor.last_name].filter(Boolean).join(' ') ??
    `#${fallbackId}`
  );
}

export default function PublicMatchView({ match }: PublicMatchViewProps) {
  return (
    <Card title={`Mat ${match.matNumber} – Round ${match.round}`}>
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <p className="font-semibold">
            🟥 {getName(match.competitor1, match.competitor1Id)}
          </p>
          <p className="text-lg font-bold">{match.scoreCompetitor1}</p>
        </div>
        <div className="flex justify-between items-center">
          <p className="font-semibold">
            🟩 {getName(match.competitor2, match.competitor2Id)}
          </p>
          <p className="text-lg font-bold">{match.scoreCompetitor2}</p>
        </div>

        {match.status && (
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Status: <span className="font-medium">{match.status}</span>
          </p>
        )}

        {match.video_url && (
          <div className="mt-3">
            <p className="text-sm font-medium mb-1">🎥 Match Video</p>
            <video controls className="w-full rounded border">
              <source src={match.video_url} type="video/mp4" />
              Your browser does not support the video tag.
            </video>
          </div>
        )}
      </div>
    </Card>
  );
}
