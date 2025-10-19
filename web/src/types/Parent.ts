// web/src/lib/types/Parent.ts
import type { RoleType } from '@/constants/enums';
import type { Wrestler } from './Wrestler';

export interface Parent {
  /** Core User fields */
  id: number;
  first_name: string;
  last_name: string;
  full_name?: string;
  email: string;

  /** Exactly what comes down from your backend */
  roles: RoleType[];

  /** Parent-specific data */
  children: Wrestler[];

  /** Any optional client-only props */
  age?: number;
  address?: string;
}
