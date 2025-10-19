// File: web/src/lib/types/Notification.ts

export interface Notification {
    id: number;
  
    // Core fields
    type: string;               // e.g. "REGISTRATION", "MATCH_START"
    channel?: string | null;    // delivery channel, if any
    message: string;
    payload?: Record<string, unknown> | null;
    attachments?: unknown[] | null;
  
    // Status & timestamps
    status?: string | null;
    sent_at?: string | null;    // ISO timestamp
    createdAt: string;          // ISO timestamp (mapped from `@default(now())`)
  
    // Optional template/subject
    subject?: string | null;
    templateKey?: string | null;
  
    // Relations / foreign keys
    tournamentId?: number | null;
    senderId?: number | null;
    receiverId?: number | null;
    userId?: number | null;
  
    // Convenience embeds (only if you `include` them server-side)
    user?: { full_name?: string } | null;
    sender?: { full_name?: string } | null;
    receiver?: { full_name?: string } | null;
    tournament?: { name?: string } | null;
  }
  