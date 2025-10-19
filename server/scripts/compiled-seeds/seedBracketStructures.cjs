// File: server/scripts/seedHelpers/seedBracketStructures.ts

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedBracketStructures() {
  const names = [
    'Single Elimination',        // one loss and you are out
    'Double Elimination',        // drop to consolation after one loss
    'Pool + Elimination',        // pool play followed by elimination rounds
    '8-Man Bracket',             // 8 competitors, single-elim
    '16-Man Bracket',            // 16 competitors, single-elim
    '32-Man Bracket',            // 32 competitors, single-elim
    'Round Robin Pool',          // wrestle everyone in pool
    'Swiss System',              // several rounds, top records advance
    'Consolation Bracket',       // early losers fight for "B" title
    'Ladder Bracket',            // move up to tougher opponents
    'Compass Bracket',           // hybrid of elim + consolation
    'Scissor Bracket',           // dual brackets feed into each other
  ];

  let count = 0;

  for (const name of names) {
    try {
      await prisma.bracketStructure.upsert({
        where: { name },
        update: {},
        create: { name, is_test: true },
      });
      count++;
    } catch (err) {
      console.warn(`⚠️ Skipped '${name}' due to error:`, err.message);
    }
  }

  console.log(`✅ Seeded ${count} bracket structures.`);
}

async function main() {
  console.log('🔄 Starting Bracket Structures seeding…');
  try {
    await seedBracketStructures();
    console.log('🎉 Bracket Structures seeding completed.');
  } catch (err) {
    console.error('❌ Error during Bracket Structures seeding:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
