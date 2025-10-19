const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const DATA_DIR = path.join(__dirname, '../../data/nces/Cleaned/');
const TARGET_FILES = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('_Public.csv'));

const parseLevel = (lo, hi) => {
  const low = parseInt(lo || '', 10);
  const high = parseInt(hi || '', 10);
  if (isNaN(low) || isNaN(high)) return 'Other/Unknown';
  if (low <= 2 && high <= 6) return 'Elementary';
  if (low <= 5 && high <= 8) return 'Middle';
  if (low <= 8 && high >= 9) return 'High School';
  return 'Other/Unknown';
};

async function seedSchoolsPublicWFile(file) {
  const fullPath = path.join(DATA_DIR, file);
  const rows = [];

  // Step 1: Load all rows into memory
  await new Promise((resolve, reject) => {
    fs.createReadStream(fullPath)
      .pipe(csv({
        mapHeaders: ({ header }) => header.replace(/^\uFEFF/, '').trim(),
      }))
      .on('data', (row) => {
        rows.push(row);
      })
      .on('end', resolve)
      .on('error', reject);
  });

  // Step 2: Insert/upsert one row at a time
  let count = 0;
  for (const row of rows) {
    try {
      const source_id = row['NCES School ID']?.trim();
      const name = row['School Name']?.trim();
      const city = row['City']?.trim() || '';
      const state = row['State']?.trim();
      const zip = row['ZIP']?.trim() || '';
      const country = row['Country Name']?.trim();
      const loGrade = row['Low Grade'];
      const hiGrade = row['High Grade'];
      const level = parseLevel(loGrade, hiGrade);

      if (!source_id || !name || !state) {
        console.warn('⛔ Skipped Row:', { source_id, name, state });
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
          country,
          level,
          is_test: true,
          street: '',
        },
      });

      count++;
    } catch (err) {
      console.warn(`⚠️ Skipped row due to error:`, err.message);
    }
  }

  console.log(`✅ ${file}: Inserted or upserted ${count} public school records.`);
}

async function seedSchoolsPublic() {
  console.log('🔄 Starting Public School seeding…');
  try {
    for (const file of TARGET_FILES) {
      await seedSchoolsPublicWFile(file);
    }
    console.log('🎉 Public School seeding completed.');
  } catch (err) {
    console.error('❌ Error during Public School seeding:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

seedSchoolsPublic();
