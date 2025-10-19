// File: web/src/types/Token.ts

/**
 * Represents an authentication token stored in localStorage
 * and returned by the backend Token model.
 */
export interface Token {
    /** The primary key (auto-incremented ID) */
    id: number;
    /** JWT access token for authorization */
    accessToken: string;
    /** Optional refresh token for obtaining new access tokens */
    refreshToken?: string;
    /** Expiration timestamp (ISO 8601 string) */
    expiresAt: string;
    /** The user ID this token belongs to */
    userId: number;
    /** Record creation timestamp (ISO 8601 string) */
    createdAt: string;
    /** Record update timestamp (ISO 8601 string) */
    updatedAt: string;
  }
  