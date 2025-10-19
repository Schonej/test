// File: server/scripts/seedHelpers/seedDev.ts

const { PrismaClient } = require('@prisma/client');
const { seedUsers } = require( './seedUsers.cjs');
const { seedSchoolsPrivate } = require( './seedSchoolsPrivate.cjs');
const { seedSchoolsPublic } = require( './seedSchoolsPublic.cjs');
const { seedSports } = require( './seedSports.cjs');
const { seedTournamentTypes } = require( './seedTournamentTypes.cjs');
const { seedBracketStructures } = require( './seedBracketStructures.cjs');
const { seedCoaches } = require( './seedCoaches.cjs');
const { seedWrestlers } = require( './seedWrestlers.cjs');
const { seedTournaments } = require( './seedTournaments.cjs');

const prisma = new PrismaClient();
const IS_PRODUCTION = process.env.NODE_ENV === 'production' || process.env.SEED_MODE === 'prod';

async function cleanup() {
  console.log('🧹 Cleaning up test data...');
  await prisma.match.deleteMany({ where: { is_test: true } });
  await prisma.notification.deleteMany({ where: { is_test: true } });
  await prisma.roleAssignment.deleteMany({ where: { is_test: true } });
  await prisma.weighIn.deleteMany({ where: { is_test: true } });
  await prisma.tournamentRegistration.deleteMany({ where: { is_test: true } });
  await prisma.tournamentWrestler.deleteMany({ where: { is_test: true } });
  await prisma.tournament.deleteMany({ where: { is_test: true } });
  await prisma.subscription.deleteMany({});
  await prisma.payment.deleteMany({});
  console.log('✅ Cleanup complete.');
}

async function main() {
  console.log(`🔄 Starting ${IS_PRODUCTION ? 'SAFE' : 'FULL'} seed...`);
  try {
    if (!IS_PRODUCTION) {
      await cleanup();
    } else {
      console.log('⚠️ Skipping destructive cleanup in production mode.');
    }

    console.log('→ Seeding users...');
    await seedUsers();

    console.log('→ Seeding private schools...');
    await seedSchoolsPrivate();

    console.log('→ Seeding public schools...');
    await seedSchoolsPublic();

    console.log('→ Seeding sports...');
    await seedSports();

    console.log('→ Seeding tournament types...');
    await seedTournamentTypes();

    console.log('→ Seeding bracket structures...');
    await seedBracketStructures();

    console.log('→ Seeding coaches and teams...');
    await seedCoaches();

    console.log('→ Seeding wrestlers...');
    await seedWrestlers();

    console.log('→ Seeding tournaments...');
    await seedTournaments();

    console.log('🎉 Dev seed completed.');
  } catch (err) {
    console.error('❌ Error during seed:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Safe universal exec check for Node (ts-node or compiled)
if (require.main === module) {
  main();
}
