// File: server/scripts/seedHelpers/seedSports.ts
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedSports() {
  const names = [
    'Wrestling',
    'Freestyle',
    'Greco-Roman',
    'Folkstyle',
    'Submission',
    'Beach Wrestling',
  ];

  let count = 0;

  for (const name of names) {
    try {
      await prisma.sport.upsert({
        where: { name },
        update: {},
        create: { name, is_test: true },
      });
      count++;
    } catch (err) {
      console.warn(`⚠️ Skipped '${name}' due to error:`, err.message);
    }
  }

  console.log(`✅ Seeded ${count} sports.`);
}

// Run this directly if called via node/ts-node
async function main() {
  console.log('🔄 Starting Sports seeding…');
  try {
    await seedSports();
    console.log('🎉 Sports seeding completed.');
  } catch (err) {
    console.error('❌ Error during Sports seeding:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
