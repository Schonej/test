// File: web/src/types/Coach.ts

//import { User } from './User'
import { Wrestler } from './Wrestler'
import { Tournament } from './Tournament'
import { Notification } from './Notification'

/**
 * The shape of a “Coach” in your frontend.
 * Mirrors the User record plus coach-specific relations.
 */
export interface Coach {
  /** Core user fields */
  id: number
  username: string
  first_name: string
  last_name: string
  full_name?: string
  email: string
  roles: string[]        // should include "Coach"
  profile_picture_url?: string

  /** FK back to a TeamClub */
  teamId?: number

  /** Optional relations (only present if you include them in your query) */
  myWrestlers?: Wrestler[]       // from GET /api/coaches/my-wrestlers
  myTournaments?: Tournament[]   // from GET /api/coaches/my-tournaments
  notifications?: Notification[] // from GET /api/coaches/notifications
}

/**
 * The data returned by the “overview” endpoint.
 */
export interface CoachOverview {
  /** Basic coach profile */
  coach: Coach
  /** Total number of wrestlers this coach follows/manages */
  totalWrestlers: number
  /** Total number of tournaments this coach is involved with */
  totalTournaments: number
  /** Unread notification count */
  unreadNotifications: number
}
