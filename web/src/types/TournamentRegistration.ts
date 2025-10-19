// File: web/src/types/TournamentRegistration.ts

import { RegistrationStatus } from '@/constants/enums';

export interface TournamentRegistration {
  /** Primary key */
  id: number;

  /** FK to the tournament */
  tournamentId: number;

  /** FK to the user */
  userId: number;

  /** Whether the entry fee has been paid */
  feePaid: boolean;

  /** Current registration status */
  status: RegistrationStatus;

  /** When the user registered (ISO timestamp) */
  registered_at: string;

  /** Timestamps for record management */
  created_at?: string;
  updated_at?: string;

  /** Optional relation payloads if you include them in your query */
  tournament?: {
    id: number;
    name: string;
    slug: string;
  };
  user?: {
    id: number;
    full_name?: string;
  };
}
