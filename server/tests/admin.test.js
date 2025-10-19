// tests/adminController.test.js

/**
 * To run:
 *   1. Install dev dependencies:
 *      npm install --save-dev jest supertest
 *   2. In package.json, set:
 *      "scripts": {
 *        "test": "jest --detectOpenHandles --forceExit"
 *      }
 *   3. Run: npm test
 *
 * Note: make sure your test environment uses a separate database/schema,
 * and that prisma.$disconnect() is called after all tests.
 */

import request from 'supertest';
import app from '../app.js';      // your main Express app
import prisma from '../prisma.js';
import jwt from 'jsonwebtoken';

// --- CONFIGURE THESE TO MATCH YOUR ENV ---
const JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
const ADMIN_PAYLOAD = { userId: 999, roles: ['Admin'] };

/**
 * Generate a signed JWT for testing.
 * If your actual token payload differs, adjust accordingly.
 */
function generateTestJwt(payload = ADMIN_PAYLOAD) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
}

let adminToken;

beforeAll(async () => {
  // 1) Clean out test data (in case tests were run before)
  await prisma.systemLog.deleteMany();
  await prisma.roleAssignment.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.tournamentRegistration.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.match.deleteMany();
  await prisma.tournament.deleteMany();
  await prisma.user.deleteMany();

  // 2) Seed minimum data:
  // ─── Users ───────────────────────────────────────────────────────────────────────
  await prisma.user.createMany({
    data: [
      {
        id: 1,
        full_name: 'Test Coach',
        is_test: true,
        roles: ['Coach'],
        division: 'Novice',
        experience_level: 'Beginner',
        lastLoginAt: new Date(),
        createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
      },
      {
        id: 2,
        full_name: 'Test Parent',
        is_test: true,
        roles: ['Parent'],
        division: 'Novice',
        experience_level: 'Intermediate',
        lastLoginAt: new Date(),
        createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
      },
      {
        id: 3,
        full_name: 'Real Wrestler',
        is_test: false,
        roles: ['Wrestler'],
        division: 'Varsity',
        experience_level: 'Advanced',
        lastLoginAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000), // 20 days ago
        createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
      },
    ],
  });

  // ─── RoleAssignments ─────────────────────────────────────────────────────────────
  await prisma.roleAssignment.createMany({
    data: [
      { id: 1, tournamentId: 100, role: 'Coach', userId: 1 },
      { id: 2, tournamentId: 100, role: 'Parent', userId: 2 },
      { id: 3, tournamentId: 101, role: 'Admin', userId: 3 },
    ],
  });

  // ─── Tournaments ─────────────────────────────────────────────────────────────────
  await prisma.tournament.createMany({
    data: [
      { id: 100, name: 'Tournament A', status: 'open', location: { city: 'St. Paul', state: 'MN' } },
      { id: 101, name: 'Tournament B', status: 'closed', location: { city: 'Minneapolis', state: 'MN' } },
    ],
  });

  // ─── Matches ─────────────────────────────────────────────────────────────────────
  await prisma.match.createMany({
    data: [
      { id: 1, tournamentId: 100, status: 'scheduled' },
      { id: 2, tournamentId: 100, status: 'completed' },
      { id: 3, tournamentId: 101, status: 'in_progress' },
    ],
  });

  // ─── Payments ────────────────────────────────────────────────────────────────────
  await prisma.payment.createMany({
    data: [
      { id: 1, status: 'completed', amount: 5000 },
      { id: 2, status: 'failed', amount: 2000 },
      { id: 3, status: 'completed', amount: 3000 },
    ],
  });

  // ─── Registrations ───────────────────────────────────────────────────────────────
  await prisma.tournamentRegistration.createMany({
    data: [
      { id: 1, tournamentId: 100, status: 'pending' },
      { id: 2, tournamentId: 100, status: 'paid' },
      { id: 3, tournamentId: 101, status: 'cancelled' },
    ],
  });

  // ─── Weigh-Ins ───────────────────────────────────────────────────────────────────
  await prisma.weighIn.createMany({
    data: [
      { id: 1, wrestlerId: 3, weight: 120, tournamentId: 100 },
      { id: 2, wrestlerId: 3, weight: 125, tournamentId: 101 },
    ],
  });

  // ─── Subscriptions ───────────────────────────────────────────────────────────────
  await prisma.subscription.createMany({
    data: [
      { id: 1, userId: 1, plan: 'free', status: 'active' },
      { id: 2, userId: 2, plan: 'premium', status: 'cancelled' },
    ],
  });

  // ─── System Logs ─────────────────────────────────────────────────────────────────
  const now = new Date();
  await prisma.systemLog.createMany({
    data: [
      {
        id: 1,
        message: 'User login',
        type: 'user',
        actorId: 1,
        targetType: 'User',
        targetId: 1,
        metadata: { ip: '127.0.0.1' },
        createdAt: now,
      },
      {
        id: 2,
        message: 'Match started',
        type: 'match',
        actorId: 3,
        targetType: 'Match',
        targetId: 1,
        metadata: null,
        createdAt: now,
      },
      {
        id: 3,
        message: 'Payment failed',
        type: 'error',
        actorId: 2,
        targetType: 'Payment',
        targetId: 2,
        metadata: { reason: 'card_declined' },
        createdAt: now,
      },
    ],
  });

  // 3) Generate a valid Admin JWT
  adminToken = generateTestJwt();
});

afterAll(async () => {
  // Clean up all test data
  await prisma.systemLog.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.tournamentRegistration.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.match.deleteMany();
  await prisma.tournament.deleteMany();
  await prisma.roleAssignment.deleteMany();
  await prisma.user.deleteMany();
  await prisma.$disconnect();
});

describe('AdminController Endpoints', () => {
  describe('GET /api/admin/user-counts', () => {
    it('should return correct counts without testOnly filter', async () => {
      const res = await request(app)
        .get('/api/admin/user-counts')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // Check basic totals
      expect(res.body.totalUsers).toBe(3);
      expect(res.body.totalTestUsers).toBe(2);
      expect(res.body.totalNonTestUsers).toBe(1);

      // activeUsers7d: two users logged in within 7 days (id=1 and id=2)
      expect(res.body.activeUsers7d).toBe(2);

      // countsByRole should include Coach=1, Parent=1, Wrestler=1
      expect(res.body.countsByRole).toEqual(
        expect.arrayContaining([
          { role: 'Coach', count: 1 },
          { role: 'Parent', count: 1 },
          { role: 'Wrestler', count: 1 },
        ])
      );

      // countsByRoleAndTest should break down test vs non-test
      expect(res.body.countsByRoleAndTest).toEqual(
        expect.arrayContaining([
          { role: 'Coach', is_test: true, count: 1 },
          { role: 'Parent', is_test: true, count: 1 },
          { role: 'Wrestler', is_test: false, count: 1 },
        ])
      );
    });

    it('should filter to testOnly=true', async () => {
      const res = await request(app)
        .get('/api/admin/user-counts?testOnly=true')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // totalUsers and totalTestUsers still reflect all in DB
      expect(res.body.totalUsers).toBe(3);
      expect(res.body.totalTestUsers).toBe(2);

      // countsByRole should only reflect users with is_test=true
      expect(res.body.countsByRole).toEqual(
        expect.arrayContaining([
          { role: 'Coach', count: 1 },
          { role: 'Parent', count: 1 },
        ])
      );
      // should not include Wrestler
      expect(res.body.countsByRole).not.toEqual(
        expect.arrayContaining([{ role: 'Wrestler', count: 1 }])
      );
    });

    it('should return 400 for invalid testOnly value', async () => {
      await request(app)
        .get('/api/admin/user-counts?testOnly=banana')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(400);
    });
  });

  describe('GET /api/admin/role-assignments', () => {
    it('returns global assignment stats without filter', async () => {
      const res = await request(app)
        .get('/api/admin/role-assignments')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.totalAssignments).toBe(3);

      // countsByRoleGlobal should have Coach=1, Parent=1, Admin=1
      expect(res.body.countsByRoleGlobal).toEqual(
        expect.arrayContaining([
          { role: 'Coach', count: 1 },
          { role: 'Parent', count: 1 },
          { role: 'Admin', count: 1 },
        ])
      );

      // countsByTournament should show tournamentId 100 with 2, and 101 with 1
      expect(res.body.countsByTournament).toEqual(
        expect.arrayContaining([
          { tournamentId: 100, count: 2 },
          { tournamentId: 101, count: 1 },
        ])
      );

      // countsByTournamentAndRole should include {100, 'Coach',1}, {100,'Parent',1}, {101,'Admin',1}
      expect(res.body.countsByTournamentAndRole).toEqual(
        expect.arrayContaining([
          { tournamentId: 100, role: 'Coach', count: 1 },
          { tournamentId: 100, role: 'Parent', count: 1 },
          { tournamentId: 101, role: 'Admin', count: 1 },
        ])
      );
    });

    it('filters by tournamentId', async () => {
      const res = await request(app)
        .get('/api/admin/role-assignments?tournamentId=100')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.totalAssignments).toBe(2);
      expect(res.body.countsByRoleGlobal).toEqual(
        expect.arrayContaining([
          { role: 'Coach', count: 1 },
          { role: 'Parent', count: 1 },
        ])
      );
      expect(res.body.countsByTournament).toEqual([
        { tournamentId: 100, count: 2 },
      ]);
    });

    it('returns 400 for invalid tournamentId', async () => {
      await request(app)
        .get('/api/admin/role-assignments?tournamentId=abc')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(400);
    });
  });

  describe('GET /api/admin/dashboard-stats', () => {
    it('returns the expected dashboard metrics', async () => {
      const res = await request(app)
        .get('/api/admin/dashboard-stats')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // USERS
      expect(res.body.totalUsers).toBe(3);
      expect(res.body.countsByRole).toEqual(
        expect.arrayContaining([
          { role: 'Coach', count: 1 },
          { role: 'Parent', count: 1 },
          { role: 'Wrestler', count: 1 },
        ])
      );

      // TOURNAMENTS
      expect(res.body.totalTournaments).toBe(2);
      expect(res.body.countsByTournamentStatus).toEqual(
        expect.arrayContaining([
          { status: 'open', count: 1 },
          { status: 'closed', count: 1 },
        ])
      );
      expect(res.body.countsByTournamentState).toEqual(
        expect.arrayContaining([{ state: 'MN', count: 2 }])
      );

      // MATCHES
      expect(res.body.totalMatches).toBe(3);
      expect(res.body.countsByMatchStatus).toEqual(
        expect.arrayContaining([
          { status: 'scheduled', count: 1 },
          { status: 'completed', count: 1 },
          { status: 'in_progress', count: 1 },
        ])
      );
      expect(res.body.countsByMatchesPerTournament).toEqual(
        expect.arrayContaining([
          { tournamentId: 100, count: 2 },
          { tournamentId: 101, count: 1 },
        ])
      );

      // PAYMENTS
      expect(res.body.totalPayments).toBe(3);
      expect(res.body.countsByPaymentStatus).toEqual(
        expect.arrayContaining([
          { status: 'completed', count: 2 },
          { status: 'failed', count: 1 },
        ])
      );
      // totalRevenue = 5000 + 3000 = 8000
      expect(res.body.totalRevenue).toBe(8000);

      // REGISTRATIONS
      expect(res.body.totalRegistrations).toBe(3);
      expect(res.body.countsByRegistrationStatus).toEqual(
        expect.arrayContaining([
          { status: 'pending', count: 1 },
          { status: 'paid', count: 1 },
          { status: 'cancelled', count: 1 },
        ])
      );

      // WEIGH-INS
      expect(res.body.totalWeighIns).toBe(2);

      // SUBSCRIPTIONS
      expect(res.body.totalSubscriptions).toBe(2);
      expect(res.body.countsBySubscriptionStatus).toEqual(
        expect.arrayContaining([
          { status: 'active', count: 1 },
          { status: 'cancelled', count: 1 },
        ])
      );
    });
  });

  describe('GET /api/admin/system-logs', () => {
    it('returns logs plus summary metrics (no filters)', async () => {
      const res = await request(app)
        .get('/api/admin/system-logs')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.totalLogCount).toBe(3);
      expect(res.body.countsByLogType).toEqual(
        expect.arrayContaining([
          { type: 'user', count: 1 },
          { type: 'match', count: 1 },
          { type: 'error', count: 1 },
        ])
      );
      expect(res.body.countsByEntityType).toEqual(
        expect.arrayContaining([
          { targetType: 'User', count: 1 },
          { targetType: 'Match', count: 1 },
          { targetType: 'Payment', count: 1 },
        ])
      );
      // Top user-trigger: actorId=1 (once), 2 (once), 3 (once). Ordering can be any, but length=3
      expect(res.body.countsByUserTrigger.length).toBeGreaterThanOrEqual(3);

      // logs array length defaults to 100 but there are only 3
      expect(res.body.logs.length).toBe(3);
      // Each log should have id, message, type, actorId, targetType, targetId, metadata, createdAt, user, tournament
      const sampleLog = res.body.logs[0];
      expect(sampleLog).toEqual(
        expect.objectContaining({
          id: expect.any(Number),
          message: expect.any(String),
          type: expect.any(String),
          actorId: expect.any(Number),
          targetType: expect.any(String),
          targetId: expect.any(Number),
          metadata: expect.anything(), // can be null or object
          createdAt: expect.any(String),
          user: expect.objectContaining({ full_name: expect.any(String) }),
          tournament: expect.anything(), // null or { name }
        })
      );
    });

    it('filters by type=match', async () => {
      const res = await request(app)
        .get('/api/admin/system-logs?type=match')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      // Only the one log with type='match'
      expect(res.body.logs.length).toBe(1);
      expect(res.body.logs[0].type).toBe('match');
    });

    it('respects limit parameter', async () => {
      const res = await request(app)
        .get('/api/admin/system-logs?limit=1')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.logs.length).toBe(1);
    });

    it('returns 400 for invalid limit', async () => {
      await request(app)
        .get('/api/admin/system-logs?limit=9999')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(400);
    });
  });
});
