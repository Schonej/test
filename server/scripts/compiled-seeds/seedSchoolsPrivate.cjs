// File: compiled-seeds/seedSchoolsPrivate.cjs

const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const DATA_DIR = path.join(__dirname, '../../data/nces/Cleaned/');
const TARGET_FILES = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('_Private.csv'));

const parseLevel = (lo, hi) => {
  const low = parseInt(lo);
  const high = parseInt(hi);
  if (low <= 2 && high <= 6) return 'Elementary';
  if (low <= 5 && high <= 8) return 'Middle';
  if (low <= 8 && high >= 9) return 'High School';
  return 'Other/Unknown';
};

async function seedSchoolsPrivateWFile(file) {
  const fullPath = path.join(DATA_DIR, file);
  const rows = [];

  // Step 1: Read all rows into memory first
  await new Promise((resolve, reject) => {
    fs.createReadStream(fullPath)
      .pipe(csv())
      .on('data', (rawRow) => {
        const row = {};
        for (const [key, val] of Object.entries(rawRow)) {
          row[key.trim()] = val?.trim() ?? '';
        }
        rows.push(row);
      })
      .on('end', resolve)
      .on('error', reject);
  });

  // Step 2: Process rows one by one (avoids connection pool overload)
  let count = 0;
  for (const row of rows) {
    try {
      const source_id = row['PSS_SCHOOL_ID'] ?? '';
      const name = row['PSS_INST'] ?? '';
      const city = row['PSS_CITY'] ?? '';
      const state = row['PSS_STABB'] ?? '';
      const zip = row['PSS_ZIP5'] ?? '';
      const loGrade = row['LoGrade'] ?? '';
      const hiGrade = row['HiGrade'] ?? '';
      const level = parseLevel(loGrade, hiGrade);

      if (!source_id || !name || !state) {
        console.warn(`⛔ Skipped Row:`, { source_id, name, state });
        continue;
      }

      await prisma.school.upsert({
        where: { source_id },
        update: {},
        create: {
          source_id,
          name,
          city,
          state,
          zip,
          street: '',
          level,
          is_test: true,
        },
      });

      count++;
    } catch (err) {
      console.warn(`⚠️ Skipped row due to error:`, err.message);
    }
  }

  console.log(`✅ ${file}: Inserted or upserted ${count} private school records.`);
}

async function seedSchoolsPrivate() {
  console.log('🔄 Starting Private School seeding…');
  try {
    for (const file of TARGET_FILES) {
      await seedSchoolsPrivateWFile(file);
    }
    console.log('🎉 Private School seeding completed.');
  } catch (err) {
    console.error('❌ Error during Private School seeding:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

seedSchoolsPrivate();
