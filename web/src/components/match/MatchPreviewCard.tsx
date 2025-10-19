// File: components/match/MatchPreviewCard.tsx
"use client";

import React from "react";
import type { Match } from "@/types/Match";
import Card from "@/components/ui/Card";

interface MatchPreviewCardProps {
  match: Match;
  className?: string;
  onClick?: () => void;
}

export default function MatchPreviewCard({ match, className = "", onClick }: MatchPreviewCardProps) {
  const { competitor1, competitor2, round, matNumber, scheduled_at } = match;

  return (
    <Card
      className={`p-4 shadow-md border border-gray-200 dark:border-zinc-700 ${className}`}
      onClick={onClick}
    >
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm text-gray-500">Mat #{matNumber}</span>
        <span className="text-sm text-gray-500">Round {round ?? "—"}</span>
      </div>

      <div className="font-semibold text-lg mb-1">
        {competitor1?.full_name ?? "TBD"} vs. {competitor2?.full_name ?? "TBD"}
      </div>

      {scheduled_at && (
        <div className="text-xs text-gray-600 dark:text-gray-400">
          Scheduled: {new Date(scheduled_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </div>
      )}
    </Card>
  );
}
