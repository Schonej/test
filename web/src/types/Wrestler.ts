import { User } from "./User";
import { Match } from "./Match";
import { WeighIn } from "./WeighIn";
import { Team } from "./Team";
import { School } from "./School";
import { TournamentRegistration } from "./TournamentRegistration";
import { Tournament } from "./Tournament";
import { Notification } from "./Notification";
import type { RoleType } from '@/constants/enums';


export interface Wrestler {
    id: number;
  
    // Core Identity
    first_name: string;
    last_name: string;
    full_name?: string;
    sex?: string;
    profile_picture_url?: string;
  
    // Performance
    weight_class?: string;
    division?: string;
    state_rank?: number;
    win_count?: number;
    loss_count?: number;
  
    // Status
    checked_in?: boolean;
    has_weighed_in?: boolean;
    weight_at_weigh_in?: number;
    is_test?: boolean;
    source?: string;       // e.g., 'seed', 'user', 'import'
    source_id?: string;
  
    // Foreign Keys
    team_id?: number;
    tournament_id?: number;
  
    // Relations
    user?: User;
    team?: Team;
    school?: School;
    tournaments?: Tournament[]; // optional if using TournamentRegistration
    tournamentRegistration?: TournamentRegistration[];
    matches?: Match[];
    weighInRecords?: WeighIn[];

    seedNumber?: number; // Seed number for tournaments
  
    // Timestamps
    created_at?: string;
    updated_at?: string;

    notifications?: Notification[];
    roles?: RoleType[]; 
  }
  
  