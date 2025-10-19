// controllers/adminController.js

import prisma from '../prisma.js';

/**
 * @swagger
 * /api/admin/user-counts:
 *   get:
 *     summary: Get global user-counts by various metrics
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: testOnly
 *         schema:
 *           type: boolean
 *         description: 'If true, only count test users (is_test = true)'
 *         required: false
 *     responses:
 *       200:
 *         description: Various user counts and breakdowns
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 totalUsers:
 *                   type: integer
 *                   description: Total number of users (including test and non-test)
 *                 totalTestUsers:
 *                   type: integer
 *                   description: Number of users where is_test = true
 *                 totalNonTestUsers:
 *                   type: integer
 *                   description: Number of users where is_test = false
 *                 activeUsers7d:
 *                   type: integer
 *                   description: Number of users who logged in within the last 7 days
 *                 countsByRole:
 *                   type: array
 *                   description: Number of users grouped by role (all users)
 *                   items:
 *                     type: object
 *                     properties:
 *                       role:
 *                         type: string
 *                       count:
 *                         type: integer
 *                 countsByRoleAndTest:
 *                   type: array
 *                   description: Number of users grouped by role AND test-flag
 *                   items:
 *                     type: object
 *                     properties:
 *                       role:
 *                         type: string
 *                       is_test:
 *                         type: boolean
 *                       count:
 *                         type: integer
 *                 countsByDivision:
 *                   type: array
 *                   description: Number of users grouped by division
 *                   items:
 *                     type: object
 *                     properties:
 *                       division:
 *                         type: string
 *                       count:
 *                         type: integer
 *                 countsByExperienceLevel:
 *                   type: array
 *                   description: Number of users grouped by experience level
 *                   items:
 *                     type: object
 *                     properties:
 *                       experience_level:
 *                         type: string
 *                       count:
 *                         type: integer
 *       400:
 *         description: Bad request (invalid query param)
 *       500:
 *         description: Server error
 */
export const getUserStats = async (req, res) => {
  // 1) Cast `testOnly` → boolean
  let testOnlyFlag = false;
  if (req.query.testOnly !== undefined) {
    const q = req.query.testOnly;
    if (q === 'true' || q === '1' || q === 1 || q === true) {
      testOnlyFlag = true;
    } else if (q === 'false' || q === '0' || q === 0 || q === false) {
      testOnlyFlag = false;
    } else {
      return res
        .status(400)
        .json({ error: "Invalid value for `testOnly`. Must be boolean." });
    }
  }

  try {
    // 2) Always fetch total counts (regardless of testOnly)
    const [totalUsers, totalTestUsers] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { is_test: true } }),
    ]);
    const totalNonTestUsers = totalUsers - totalTestUsers;

    // 3) Active Users last 7 days
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const activeUsers7d = await prisma.user.count({
      where: { lastLoginAt: { gte: sevenDaysAgo } },
    });

    // 4) Fetch all users for breakdowns (possibly filtered by testOnlyFlag)
    const users = await prisma.user.findMany({
      select: {
        roles: true,
        is_test: true,
        division: true,
        experience_level: true,
      },
      ...(testOnlyFlag && { where: { is_test: true } }),
    });

    // 5) Build tally objects
    const roleCounts = {};
    const roleAndTestCounts = {};
    const divisionCounts = {};
    const expCounts = {};

    users.forEach(({ roles, is_test, division, experience_level }) => {
      // a) Role-only tally
      roles.forEach((r) => {
        roleCounts[r] = (roleCounts[r] || 0) + 1;

        // b) Role ∧ is_test tally
        const keyRT = `${r}::${is_test}`;
        roleAndTestCounts[keyRT] = (roleAndTestCounts[keyRT] || 0) + 1;
      });

      // c) Division tally
      if (division) {
        divisionCounts[division] = (divisionCounts[division] || 0) + 1;
      }

      // d) Experience-level tally
      if (experience_level) {
        expCounts[experience_level] = (expCounts[experience_level] || 0) + 1;
      }
    });

    // 6) Transform tallies → arrays
    const countsByRole = Object.entries(roleCounts).map(([role, count]) => ({
      role,
      count,
    }));
    const countsByRoleAndTest = Object.entries(roleAndTestCounts).map(
      ([key, count]) => {
        const [role, isTestStr] = key.split('::');
        return { role, is_test: isTestStr === 'true', count };
      }
    );
    const countsByDivision = Object.entries(divisionCounts).map(
      ([division, count]) => ({ division, count })
    );
    const countsByExperienceLevel = Object.entries(expCounts).map(
      ([experience_level, count]) => ({ experience_level, count })
    );

    return res.status(200).json({
      totalUsers,
      totalTestUsers,
      totalNonTestUsers,
      activeUsers7d,
      countsByRole,
      countsByRoleAndTest,
      countsByDivision,
      countsByExperienceLevel,
    });
  } catch (err) {
    console.error('Error fetching user stats:', err);
    return res.status(500).json({ error: 'Failed to fetch user stats.' });
  }
};

/**
 * @swagger
 * /api/admin/role-assignments:
 *   get:
 *     summary: Get various metrics for tournament-scoped role assignments
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: tournamentId
 *         schema:
 *           type: integer
 *         description: 'Optional: only return stats for this tournament'
 *         required: false
 *     responses:
 *       200:
 *         description: RoleAssignment counts by multiple breakdowns
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 totalAssignments:
 *                   type: integer
 *                   description: Total number of role assignments (all tournaments)
 *                 countsByRoleGlobal:
 *                   type: array
 *                   description: Number of assignments grouped by role (all tournaments)
 *                   items:
 *                     type: object
 *                     properties:
 *                       role:
 *                         type: string
 *                       count:
 *                         type: integer
 *                 countsByTournament:
 *                   type: array
 *                   description: Number of assignments grouped by tournament (all roles)
 *                   items:
 *                     type: object
 *                     properties:
 *                       tournamentId:
 *                         type: integer
 *                       count:
 *                         type: integer
 *                 countsByTournamentAndRole:
 *                   type: array
 *                   description: Number of assignments grouped by (tournament, role)
 *                   items:
 *                     type: object
 *                     properties:
 *                       tournamentId:
 *                         type: integer
 *                       role:
 *                         type: string
 *                       count:
 *                         type: integer
 *       400:
 *         description: Bad request (invalid `tournamentId`)
 *       500:
 *         description: Server error
 */
export const getRoleAssignmentStats = async (req, res) => {
  try {
    // 1) Optional filter by tournamentId
    const whereClause = {};
    if (req.query.tournamentId) {
      const tId = parseInt(req.query.tournamentId, 10);
      if (isNaN(tId)) {
        return res
          .status(400)
          .json({ error: '`tournamentId` must be a valid integer.' });
      }
      whereClause.tournamentId = tId;
    }

    // 2) Fetch all matching assignments
    const assignments = await prisma.roleAssignment.findMany({
      where: whereClause,
      select: { tournamentId: true, role: true },
    });

    // 3) totalAssignments
    const totalAssignments = assignments.length;

    // 4) Build countsByRoleGlobal
    const globalRoleCounts = {};
    // 5) Build countsByTournament
    const tournamentCounts = {};
    // 6) Build countsByTournamentAndRole
    const tourRoleCounts = {};

    assignments.forEach(({ tournamentId, role }) => {
      // a) Global role tally
      globalRoleCounts[role] = (globalRoleCounts[role] || 0) + 1;

      // b) Tournament-only tally
      tournamentCounts[tournamentId] = (tournamentCounts[tournamentId] || 0) + 1;

      // c) Tournament ∧ role tally
      const keyTR = `${tournamentId}::${role}`;
      tourRoleCounts[keyTR] = (tourRoleCounts[keyTR] || 0) + 1;
    });

    // 7) Transform globalRoleCounts → array
    const countsByRoleGlobal = Object.entries(globalRoleCounts).map(
      ([role, count]) => ({ role, count })
    );

    // 8) Transform tournamentCounts → array
    const countsByTournament = Object.entries(tournamentCounts).map(
      ([tourneyId, count]) => ({
        tournamentId: Number(tourneyId),
        count,
      })
    );

    // 9) Transform tourRoleCounts → array
    const countsByTournamentAndRole = Object.entries(tourRoleCounts).map(
      ([key, count]) => {
        const [tourneyStr, role] = key.split('::');
        return {
          tournamentId: Number(tourneyStr),
          role,
          count,
        };
      }
    );

    return res.status(200).json({
      totalAssignments,
      countsByRoleGlobal,
      countsByTournament,
      countsByTournamentAndRole,
    });
  } catch (err) {
    console.error('Error fetching role assignment stats:', err);
    return res.status(500).json({ error: 'Failed to fetch role assignment stats.' });
  }
};

/**
 * @swagger
 * /api/admin/dashboard-stats:
 *   get:
 *     summary: Get extended dashboard metrics across the system
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Various totals and breakdowns for key entities
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 totalUsers:
 *                   type: integer
 *                 countsByRole:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       role:
 *                         type: string
 *                       count:
 *                         type: integer
 *                 totalTournaments:
 *                   type: integer
 *                 countsByTournamentStatus:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       status:
 *                         type: string
 *                       count:
 *                         type: integer
 *                 countsByTournamentState:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       state:
 *                         type: string
 *                       count:
 *                         type: integer
 *                 totalMatches:
 *                   type: integer
 *                 countsByMatchStatus:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       status:
 *                         type: string
 *                       count:
 *                         type: integer
 *                 countsByMatchesPerTournament:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       tournamentId:
 *                         type: integer
 *                       count:
 *                         type: integer
 *                 totalPayments:
 *                   type: integer
 *                 countsByPaymentStatus:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       status:
 *                         type: string
 *                       count:
 *                         type: integer
 *                 totalRevenue:
 *                   type: number
 *                   description: Sum of payment.amount for completed payments
 *                 totalRegistrations:
 *                   type: integer
 *                 countsByRegistrationStatus:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       status:
 *                         type: string
 *                       count:
 *                         type: integer
 *                 totalWeighIns:
 *                   type: integer
 *                 totalSubscriptions:
 *                   type: integer
 *                 countsBySubscriptionStatus:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       status:
 *                         type: string
 *                       count:
 *                         type: integer
 *       500:
 *         description: Internal server error
 */

export async function getDashboardStats(req, res) {
  try {
    // ── USERS ─────────────────────────────────────────────────────────────────────
    const users = await prisma.user.findMany({
      select: { roles: true },
    });
    const totalUsers = users.length;
    const roleCounts = {};
    users.forEach(({ roles }) => {
      roles.forEach((r) => {
        roleCounts[r] = (roleCounts[r] || 0) + 1;
      });
    });
    const countsByRole = Object.entries(roleCounts).map(([role, count]) => ({
      role,
      count,
    }));

    // ── TOURNAMENTS ───────────────────────────────────────────────────────────────
    const tournaments = await prisma.tournament.findMany({
      select: { status: true, location: true },
    });
    const totalTournaments = tournaments.length;
    const tourStatusCounts = {};
    const tourStateCounts = {};
    tournaments.forEach(({ status, location }) => {
      tourStatusCounts[status] = (tourStatusCounts[status] || 0) + 1;
      if (location?.state) {
        tourStateCounts[location.state] =
          (tourStateCounts[location.state] || 0) + 1;
      }
    });
    const countsByTournamentStatus = Object.entries(tourStatusCounts).map(
      ([status, count]) => ({ status, count })
    );
    const countsByTournamentState = Object.entries(tourStateCounts).map(
      ([state, count]) => ({ state, count })
    );

    // ── MATCHES ───────────────────────────────────────────────────────────────────
    const matches = await prisma.match.findMany({
      select: { status: true, tournamentId: true },
    });
    const totalMatches = matches.length;
    const matchStatusCounts = {};
    const matchesByTournament = {};
    matches.forEach(({ status, tournamentId }) => {
      matchStatusCounts[status] = (matchStatusCounts[status] || 0) + 1;
      matchesByTournament[tournamentId] =
        (matchesByTournament[tournamentId] || 0) + 1;
    });
    const countsByMatchStatus = Object.entries(matchStatusCounts).map(
      ([status, count]) => ({ status, count })
    );
    const countsByMatchesPerTournament = Object.entries(matchesByTournament).map(
      ([tournamentId, count]) => ({
        tournamentId: Number(tournamentId),
        count,
      })
    );

    // ── PAYMENTS ───────────────────────────────────────────────────────────────────
    const payments = await prisma.payment.findMany({
      select: { status: true, amount: true },
    });
    const totalPayments = payments.length;
    const paymentStatusCounts = {};
    let totalRevenue = 0;
    payments.forEach(({ status, amount }) => {
      paymentStatusCounts[status] = (paymentStatusCounts[status] || 0) + 1;
      if (status === 'completed') totalRevenue += amount;
    });
    const countsByPaymentStatus = Object.entries(paymentStatusCounts).map(
      ([status, count]) => ({ status, count })
    );

    // ── REGISTRATIONS ─────────────────────────────────────────────────────────────
    const registrations = await prisma.tournamentRegistration.findMany({
      select: { status: true },
    });
    const totalRegistrations = registrations.length;
    const registrationStatusCounts = {};
    registrations.forEach(({ status }) => {
      registrationStatusCounts[status] =
        (registrationStatusCounts[status] || 0) + 1;
    });
    const countsByRegistrationStatus = Object.entries(
      registrationStatusCounts
    ).map(([status, count]) => ({ status, count }));

    // ── WEIGH-INS ──────────────────────────────────────────────────────────────────
    const totalWeighIns = await prisma.weighIn.count();

    // ── SUBSCRIPTIONS ─────────────────────────────────────────────────────────────
    const subs = await prisma.subscription.findMany({
      select: { status: true },
    });
    const totalSubscriptions = subs.length;
    const subscriptionStatusCounts = {};
    subs.forEach(({ status }) => {
      subscriptionStatusCounts[status] =
        (subscriptionStatusCounts[status] || 0) + 1;
    });
    const countsBySubscriptionStatus = Object.entries(
      subscriptionStatusCounts
    ).map(([status, count]) => ({ status, count }));

    return res.status(200).json({
      // Users
      totalUsers,
      countsByRole,

      // Tournaments
      totalTournaments,
      countsByTournamentStatus,
      countsByTournamentState,

      // Matches
      totalMatches,
      countsByMatchStatus,
      countsByMatchesPerTournament,

      // Payments
      totalPayments,
      countsByPaymentStatus,
      totalRevenue,

      // Registrations
      totalRegistrations,
      countsByRegistrationStatus,

      // Weigh-Ins
      totalWeighIns,

      // Subscriptions
      totalSubscriptions,
      countsBySubscriptionStatus,
    });
  } catch (err) {
    console.error('Error fetching dashboard stats:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * @swagger
 * /api/admin/system-logs:
 *   get:
 *     summary: Fetch system logs plus summary metrics
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           description: 'Filter by log.type (e.g. "user", "match", ...)'
 *         required: false
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 500
 *           default: 100
 *         description: 'Max number of logs to return (default: 100).'
 *         required: false
 *     responses:
 *       200:
 *         description: SystemLog entries plus overview metrics
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 totalLogCount:
 *                   type: integer
 *                 countsByLogType:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       type:
 *                         type: string
 *                       count:
 *                         type: integer
 *                 countsByEntityType:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       targetType:
 *                         type: string
 *                       count:
 *                         type: integer
 *                 countsByUserTrigger:
 *                   type: array
 *                   description: Top 10 users who generated the most logs
 *                   items:
 *                     type: object
 *                     properties:
 *                       userId:
 *                         type: integer
 *                       full_name:
 *                         type: string
 *                       count:
 *                         type: integer
 *                 logs:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                       message:
 *                         type: string
 *                       type:
 *                         type: string
 *                       actorId:
 *                         type: integer
 *                         nullable: true
 *                       targetType:
 *                         type: string
 *                         nullable: true
 *                       targetId:
 *                         type: integer
 *                         nullable: true
 *                       metadata:
 *                         type: object
 *                         nullable: true
 *                       createdAt:
 *                         type: string
 *                         format: date-time
 *                       user:
 *                         type: object
 *                         nullable: true
 *                         properties:
 *                           full_name:
 *                             type: string
 *                       tournament:
 *                         type: object
 *                         nullable: true
 *                         properties:
 *                           name:
 *                             type: string
 *       400:
 *         description: Bad request (invalid query param)
 *       500:
 *         description: Server error
 */
export async function getSystemLogs(req, res) {
  // 1) Validate / cast `limit`
  let takeAmount = 100;
  if (req.query.limit !== undefined) {
    const parsed = parseInt(req.query.limit, 10);
    if (isNaN(parsed) || parsed < 1 || parsed > 500) {
      return res
        .status(400)
        .json({ error: 'Invalid `limit`. Must be integer 1–500.' });
    }
    takeAmount = parsed;
  }

  // 2) Optional filter by log `type`
  const whereClause = {};
  if (req.query.type) {
    whereClause.type = req.query.type;
  }

  try {
    // A) Total log count (regardless of filters)
    const totalLogCount = await prisma.systemLog.count();

    // B) countsByLogType & countsByEntityType & user-trigger counts
    const allLogs = await prisma.systemLog.findMany({
      select: { type: true, targetType: true, actorId: true },
    });

    const typeCounts = {};
    const entityTypeCounts = {};
    const actorCounts = {};

    allLogs.forEach(({ type, targetType, actorId }) => {
      // log-type tally
      typeCounts[type] = (typeCounts[type] || 0) + 1;

      // entity-type tally
      if (targetType) {
        entityTypeCounts[targetType] = (entityTypeCounts[targetType] || 0) + 1;
      }

      // actor-trigger tally
      if (actorId) {
        actorCounts[actorId] = (actorCounts[actorId] || 0) + 1;
      }
    });

    const countsByLogType = Object.entries(typeCounts).map(([type, count]) => ({
      type,
      count,
    }));
    const countsByEntityType = Object.entries(entityTypeCounts).map(
      ([targetType, count]) => ({ targetType, count })
    );

    // Top 10 actors by count
    const topActors = Object.entries(actorCounts)
      .map(([actorId, count]) => ({ actorId: Number(actorId), count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
    const topActorIds = topActors.map((a) => a.actorId);
    const users = await prisma.user.findMany({
      where: { id: { in: topActorIds } },
      select: { id: true, full_name: true },
    });
    const userNameMap = {};
    users.forEach(({ id, full_name }) => {
      userNameMap[id] = full_name;
    });
    const countsByUserTrigger = topActors.map(({ actorId, count }) => ({
      userId: actorId,
      full_name: userNameMap[actorId] || '(deleted user)',
      count,
    }));

    // E) Finally, fetch the actual paged logs (with includes)
    const logs = await prisma.systemLog.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      take: takeAmount,
      include: {
        user: { select: { full_name: true } },
        tournament: { select: { name: true } },
      },
    });

    return res.status(200).json({
      totalLogCount,
      countsByLogType,
      countsByEntityType,
      countsByUserTrigger,
      logs,
    });
  } catch (err) {
    console.error('Error fetching system logs:', err);
    return res.status(500).json({ error: 'Server error' });
  }
}
