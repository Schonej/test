// File: server/scripts/seedHelpers/seedTournamentTypes.ts

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedTournamentTypes() {
  const names = [
    'Dual Meet',
    'Round Robin',
    'Single Elimination',
    'Double Elimination',
    'League',
  ];

  let count = 0;

  for (const name of names) {
    try {
      await prisma.tournamentType.upsert({
        where: { name },
        update: {},
        create: { name, is_test: true },
      });
      count++;
    } catch (err) {
      console.warn(`⚠️ Skipped '${name}' due to error:`, err.message);
    }
  }

  console.log(`✅ Seeded ${count} tournament types.`);
}

async function main() {
  console.log('🔄 Starting Tournament Types seeding…');
  try {
    await seedTournamentTypes();
    console.log('🎉 Tournament Types seeding completed.');
  } catch (err) {
    console.error('❌ Error during Tournament Types seeding:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
