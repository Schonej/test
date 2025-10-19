// web/src/types/User.ts
import type { RoleType } from '@/constants/enums';
import type { Payment } from './Payment';
import type { Subscription } from './Subscription';
import type { School } from './School';
import type { Team } from './Team';
// import type { Notification } from './Notification'; // un-comment if you need it

export interface User {
  // PK
  id: number;

  // Authentication
  username: string;
  email: string;
  password?: string;           // if you ever pull back the hash

  // Names
  first_name: string;
  last_name: string;
  full_name?: string;

  // Roles & Flags
  roles: RoleType[];
  is_test?: boolean;
  flags?: string;              // JSON blob stringified

  // Profile
  profile_picture_url?: string;
  phone_number?: string;
  device_token?: string;

  // Demographics
  sex?: string;
  date_of_birth?: string;      // ISO string
  age?: number;

  // Wrestling-specific
  division?: string;
  experience_level?: string;
  weight_class?: string;
  weight_at_weigh_in?: number;
  has_weighed_in?: boolean;
  state_rank?: number;
  win_count?: number;
  loss_count?: number;

  // Foreign keys
  school_id?: number;
  team_id?: number;
  parent_id?: number;

  // Audit timestamps
  created_at?: string;
  updated_at?: string;

  // Relations you already had
  payments?: Payment[];
  subscriptions?: Subscription[];

  school?: School;
  team?: Team;

  // Parent/child links
  parent?: User;
  children?: User[];

  // (optional) include if you need notifications client-side
  // sentNotifications?: Notification[];
  // receivedNotifications?: Notification[];
}
