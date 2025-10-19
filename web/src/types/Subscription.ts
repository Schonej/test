// File: web/src/types/Subscription.ts

import { User } from './User';
import { SubscriptionStatus } from '@/constants/enums';

/**
 * A subscription record for recurring or one-off services.
 */
export interface Subscription {
  /** Primary key */
  id: number;
  /** Stripe subscription ID (unique) */
  stripe_subscription: string;
  /** Subscription status (ACTIVE, PAST_DUE, CANCELED, UNPAID) */
  status: SubscriptionStatus;
  /** When this subscription was created (ISO 8601 string) */
  created_at: string;
  /** When this subscription was last updated (ISO 8601 string) */
  updated_at: string;

  /** FK to the user who owns this plan */
  userId: number;
  /** User relation */
  user: User;

  // Optional if you ever want to show logs or metadata in the UI:
  // systemLogs?: { id: number; message: string; createdAt: string }[];
}
