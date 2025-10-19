import { Wrestler } from './Wrestler';
import { School } from './School';
import { Coach } from './Coach';

export interface Team {
    id: number;
    name: string;
    schoolId?: number;
    is_test?: boolean;
    created_at?: string;
    updated_at?: string;
    
    wrestlers?: Wrestler[];
    school?: School;
    coaches?: Coach[];
  }
  