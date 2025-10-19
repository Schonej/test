// File: web/src/types/Match.ts

import type { Wrestler } from './Wrestler';
import type { Tournament } from './Tournament';

export interface Match {
  id: number;

  // Foreign keys
  tournamentId: number;
  competitor1Id: number;
  competitor2Id: number;
  competitor1Name: string;
  competitor2Name: string;
  winnerId?: number;

  // Prisma scalar fields
  is_test?: boolean;
  scheduled_at?: string;           // maps to DateTime? in Prisma
  durationMinutes?: number;
  scoreCompetitor1?: number;
  scoreCompetitor2?: number;
  round?: number;
  matNumber?: number;
  status?: string;
  division?: string;
  weight_class?: string;
  score_type?: string;
  win_method?: string;
  round_label?: string;
  video_url?: string;

  // Newly added fields
  durationSeconds?: number;        // via schema field
  durationTotalTime?: number;      // via schema field
  actualStartTime?: string;        // @map("actual_start_time")
  is_completed?: boolean;          // @map("is_completed")
  is_bye?: boolean;                // @map("is_bye")
  is_forfeit?: boolean;            // @map("is_forfeit")

  // Relations (if you include them server-side)
  tournament?: Tournament;
  competitor1?: Wrestler;
  competitor2?: Wrestler;
  winner?: Wrestler;
}
