// web/src/lib/api/admin/admin.ts
import { authorizedFetch } from '@/lib/api/client';

export interface UserCount {
  role: string;
  count: number;
}

/**
 * Fetch user counts from GET /api/admin/user-counts.
 * @param testOnly include only test users when true
 */
export async function getGlobalUserCounts(
  testOnly = false
): Promise<UserCount[]> {
  const qp = new URLSearchParams();
  if (testOnly) qp.set('testOnly', 'true');

  const { countsByRole } = await authorizedFetch<{
    countsByRole: UserCount[];
  }>(`/admin/user-counts?${qp.toString()}`);

  return countsByRole;
}

export interface DashboardStats {
  totalUsers: number;
  countsByRole: UserCount[];

  totalTournaments: number;
  countsByTournamentStatus: { status: string; count: number }[];
  countsByTournamentState: { state: string; count: number }[];

  totalMatches: number;
  countsByMatchStatus: { status: string; count: number }[];
  countsByMatchesPerTournament: { tournamentId: number; count: number }[];

  totalPayments: number;
  countsByPaymentStatus: { status: string; count: number }[];
  totalRevenue: number;

  totalRegistrations: number;
  countsByRegistrationStatus: { status: string; count: number }[];

  totalWeighIns: number;

  totalSubscriptions: number;
  countsBySubscriptionStatus: { status: string; count: number }[];
}

/**
 * Fetch full dashboard metrics from GET /api/admin/dashboard-stats.
 */
export async function getAdminDashboardMetrics(): Promise<DashboardStats> {
  return authorizedFetch<DashboardStats>('/api/admin/dashboard-stats');
}

export interface RoleAssignment {
  tournamentId: number;
  role: string;
  count: number;
}

export async function getRoleAssignments(
  tournamentId?: number
): Promise<RoleAssignment[]> {
  const qp = new URLSearchParams();
  if (tournamentId !== undefined) qp.set('tournamentId', String(tournamentId));

  const { countsByTournamentAndRole } = await authorizedFetch<{
    countsByTournamentAndRole: RoleAssignment[];
  }>(`/admin/role-assignments?${qp.toString()}`);

  return countsByTournamentAndRole;
}

export interface SystemLog {
  id: number;
  message: string;
  type: string;
  actorId: number | null;
  targetType: string | null;
  targetId: number | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  user?: { full_name: string };
  tournament?: { name: string };
}

export interface SystemLogsResponse {
  totalLogCount: number;
  countsByLogType: { type: string; count: number }[];
  countsByEntityType: { targetType: string; count: number }[];
  countsByUserTrigger: { userId: number; full_name: string; count: number }[];
  logs: SystemLog[];
}

export async function getSystemLogs(filters?: {
  type?: string;
  limit?: number;
}): Promise<SystemLogsResponse> {
  const qp = new URLSearchParams();
  if (filters?.type) qp.set('type', filters.type);
  if (filters?.limit !== undefined) qp.set('limit', String(filters.limit));

  return authorizedFetch<SystemLogsResponse>(
    `/admin/system-logs?${qp.toString()}`
  );
}

export async function getUserStats(
  testOnly = false
): Promise<UserCount[]> {
  const qp = new URLSearchParams();
  if (testOnly) qp.set('testOnly', 'true');

  const { countsByRole } = await authorizedFetch<{
    countsByRole: UserCount[];
  }>(`/admin/user-counts?${qp.toString()}`);

  return countsByRole;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  return authorizedFetch<DashboardStats>('/api/admin/dashboard-stats');
}
