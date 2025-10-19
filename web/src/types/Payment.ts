// File: web/src/types/Payment.ts

import { User } from './User';
import { Tournament } from './Tournament';

/**
 * A payment record for tournament entries or subscriptions.
 */
export interface Payment {
  /** Primary key */
  id: number;
  /** Stripe charge ID (unique) */
  stripe_charge: string;
  /** Human-readable name/description of the charge */
  name?: string;
  /** Amount in whole currency units (e.g. dollars) */
  amount: number;
  /** Three-letter ISO currency code (e.g. "USD") */
  currency: string;
  /** Payment status (INITIATED, SUCCEEDED, FAILED, REFUNDED) */
  status: 'INITIATED' | 'SUCCEEDED' | 'FAILED' | 'REFUNDED';
  /** When this payment was created (ISO timestamp) */
  created_at: string;

  /** FK to the user who paid */
  userId: number;
  /** FK to the related tournament */
  tournamentId: number;

  /** Relations */
  user: User;
  tournament: Tournament;

  /** Convenience for UI: the wrestler’s name (if applicable) */
  childName?: string;
}
