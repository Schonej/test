// File: web/src/lib/api/bulkUpload.ts
import { authorizedFetch } from '@/lib/api/client';
import type { User } from '@/types/User';
import type { Team } from '@/types/Team';

/**
 * Shape of the bulk‐upload response.
 */
export interface BulkResult<T> {
  message: string;
  successes: T[];
  failures: Array<{ record: Record<string, string>; error: string }>;
}

/**
 * POST /api/bulk/wrestlers
 * Upload a CSV file to bulk‐create wrestlers.
 */
export async function uploadWrestlersCSV(
  file: File
): Promise<BulkResult<User>> {
  const formData = new FormData();
  formData.append('file', file);
  return authorizedFetch<BulkResult<User>>(
    '/bulk/wrestlers',
    {
      method: 'POST',
      body: formData,
    }
  );
}

/**
 * POST /api/bulk/coaches
 * Upload a CSV file to bulk‐create coaches.
 */
export async function uploadCoachesCSV(
  file: File
): Promise<BulkResult<User>> {
  const formData = new FormData();
  formData.append('file', file);
  return authorizedFetch<BulkResult<User>>(
    '/bulk/coaches',
    {
      method: 'POST',
      body: formData,
    }
  );
}

/**
 * POST /api/bulk/teams
 * Upload a CSV file to bulk‐create teams.
 */
export async function uploadTeamsCSV(
  file: File
): Promise<BulkResult<Team>> {
  const formData = new FormData();
  formData.append('file', file);
  return authorizedFetch<BulkResult<Team>>(
    '/bulk/teams',
    {
      method: 'POST',
      body: formData,
    }
  );
}
