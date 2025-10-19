// File: server/compiled-seeds/seedWrestlers.cjs

const { PrismaClient } = require('@prisma/client');
const { faker } = require('@faker-js/faker');
const { v4: uuidv4 } = require('uuid');

const prisma = new PrismaClient();

const divisions = [
  { name: 'SixU', minAge: 5, maxAge: 6, weightClasses: ['38', '42', '46', '50', '55'] },
  { name: 'EightU', minAge: 7, maxAge: 8, weightClasses: ['44', '48', '52', '56', '60', '65'] },
  { name: 'TenU', minAge: 9, maxAge: 10, weightClasses: ['50', '55', '60', '66', '72', '78', '84'] },
  { name: 'TwelveU', minAge: 11, maxAge: 12, weightClasses: ['60', '66', '72', '78', '84', '92', '100'] },
  { name: 'HighSchool', minAge: 13, maxAge: 18, weightClasses: ['106', '113', '120', '126', '132', '138', '145', '152', '160', '170', '182', '195', '220', '285'] }
];

const TARGET_TOTAL = 1800;

async function seedWrestlers() {
  const coaches = await prisma.user.findMany({ where: { roles: { has: 'Coach' }, is_test: true } });
  const parents = await prisma.user.findMany({ where: { roles: { has: 'Parent' }, is_test: true } });

  if (!coaches.length) return console.warn('🔸 No test coaches found – run seed:coaches first.');
  if (!parents.length) return console.warn('🔸 No test parents found – run seed:users first.');

  const allSchools = await prisma.school.findMany({ where: { state: { in: ['MN', 'IA'] }, is_test: true } });
  const teams = await prisma.teamClub.findMany({ where: { is_test: true } });

  const activeSchoolIds = new Set([
    ...teams.map(t => t.schoolId),
    ...coaches.map(c => c.schoolId).filter(Boolean),
  ]);
  const schools = allSchools.filter(s => activeSchoolIds.has(s.id));

  if (!schools.length) return console.warn('🔸 No active MN/IA schools with coaches or teams.');

  const now = new Date();
  let total = 0;

  const allWeightClasses = divisions.flatMap(d => d.weightClasses.map(wc => ({ division: d.name, wc })));
  const perClassTarget = Math.ceil(TARGET_TOTAL / allWeightClasses.length);

  for (const { division, wc } of allWeightClasses) {
    const ageRange = divisions.find(d => d.name === division);
    const numWrestlers = faker.number.int({ min: 8, max: Math.max(20, perClassTarget) });

    for (let i = 0; i < numWrestlers; i++) {
      const school = faker.helpers.arrayElement(schools);
      const team = teams.length ? faker.helpers.arrayElement(teams.filter(t => t.schoolId === school.id)) : null;
      try {
        const first = faker.person.firstName();
        const last = faker.person.lastName();
        const email = faker.internet.email().toLowerCase();
        const age = faker.number.int({ min: ageRange.minAge, max: ageRange.maxAge });
        const username = `${faker.internet.userName().toLowerCase()}_${uuidv4().slice(0, 8)}`.slice(0, 100);

        const wrestler = await prisma.user.create({
          data: {
            username,
            first_name: first,
            last_name: last,
            full_name: `${first} ${last}`,
            email,
            password: faker.internet.password().slice(0, 255),
            roles: ['Wrestler'],
            sex: faker.helpers.arrayElement(['male', 'female']),
            weight_class: wc,
            weight_at_weigh_in: parseInt(wc, 10),
            state_rank: faker.number.int({ min: 1, max: 200 }),
            win_count: faker.number.int({ min: 0, max: 20 }),
            loss_count: faker.number.int({ min: 0, max: 10 }),
            has_weighed_in: true,
            age,
            division,
            data_source: 'seed',
            device_token: uuidv4(),
            phone_number: faker.phone.number(),
            profile_picture_url: faker.image.avatar().slice(0, 511),
            flags: { onboardingCompleted: faker.datatype.boolean() },
            is_test: true,
            schoolId: school.id,
            teamId: team?.id || null,
            created_at: now,
            updated_at: now,
          }
        });

        const parent = faker.helpers.arrayElement(parents);
        await prisma.user.update({ where: { id: wrestler.id }, data: { parentId: parent.id } });
        total++;
      } catch (err) {
        console.warn(`⚠️ Skipped wrestler due to error:`, err);
      }
    }
  }

  console.log(`✅ Seeded ${total} wrestlers and linked to parents.`);
}

if (require.main === module) {
  console.log('🔄 Starting wrestler seeding...');
  seedWrestlers()
    .then(() => {
      console.log('🎉 Wrestler seeding completed.');
      prisma.$disconnect();
    })
    .catch(err => {
      console.error('❌ Seeding error:', err);
      prisma.$disconnect();
      process.exit(1);
    });
}

module.exports = { seedWrestlers };
