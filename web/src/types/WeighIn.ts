import { User } from './User';

export interface WeighIn {
    id: number;
    weight: number;
    recorded_at: string;
    attemptNumber?: number;
    station?: string;
    userId: number;
    tournamentId: number;
    is_test?: boolean;
    user?: User;            // the wrestler
    stationWorker?: string;   // the coach/staff who recorded it

  }
  