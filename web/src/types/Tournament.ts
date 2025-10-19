import { TournamentStatus } from '@/constants/enums';
import { Wrestler } from './Wrestler';
import { Match }   from './Match';
import { TournamentRegistration } from './TournamentRegistration';

export type WeighInMode = 'ONSITE' | 'HOME' | 'HYBRID';
export type WeighInUnit = 'LBS' | 'KG';

export interface Tournament {
  id: number;
  name: string;
  slug: string;

  // Core dates
  date: string;                        // event date (ISO or YYYY-MM-DD)
  registration_deadline?: string;      // ISO
  created_at?: string;                 // ISO
  updated_at?: string;                 // ISO

  status: TournamentStatus;

  // Relations
  tournamentWrestlers: Wrestler[];
  matches:           Match[];
  tournamentRegistrations?: TournamentRegistration[];

  // Lookups (if you’ve included them in your .findUnique include)
  bracketStructure?:    { id: number; name: string };
  tournamentType?:      { id: number; name: string };
  sport?:               { id: number; name: string };

  // Logistics
  organizerId: number;
  affiliationId?: number;
  entry_fee?:    number;
  max_participants?: number;
  num_mats?:     number;
  location_venue?: string;

  // Display fields
  city?:        string;
  state?:       string;
  country?:     string;
  description?: string;
  flags?:       Record<string, unknown>;
  is_test?:     boolean;

  start_date?: string;
  end_date?: string;
  created_by?: number;

  // --- Weigh-In Configuration (new) ---
  weigh_in_mode?: WeighInMode;                 // ONSITE | HOME | HYBRID
  weigh_in_unit?: WeighInUnit;                 // LBS | KG
  weigh_in_start_at?: string;                  // ISO datetime
  weigh_in_end_at?: string;                    // ISO datetime
  weigh_in_variance_lbs?: number;              // decimal allowed (e.g., 0.5)
  weigh_in_require_attestation?: boolean;      // parent attestation required
  weigh_in_require_photo?: boolean;            // photo required
  weigh_in_location?: string | null;           // optional free text
  weigh_in_notes?: string | null;              // optional notes
}
