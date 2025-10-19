// File: compiled-seeds/seedCoaches.cjs

const { PrismaClient, Role } = require('@prisma/client');
const { faker } = require('@faker-js/faker');

const prisma = new PrismaClient();
const COACH_LIMIT = 200;
const teamSuffixes = ['Wrestling Team', 'Wrestlers', 'Grapplers', 'Mat Squad', 'Mat Maniacs'];

async function seedCoaches() {
  console.log('🔄 Starting coach seeding...');

  const testSchools = await prisma.school.findMany({
    where: { state: { in: ['MN', 'IA'] }, is_test: true },
  });

  if (!testSchools.length) {
    console.warn('🔸 No test schools found – run seedSchools first.');
    return;
  }

  const independent = await prisma.school.upsert({
    where: { source_id: 'independent-club' },
    update: {},
    create: {
      source_id: 'independent-club',
      name: 'Independent Wrestling Club',
      city: 'N/A',
      state: 'NA',
      zip: '',
      country: 'USA',
      street: '',
      level: 'Other/Unknown',
      is_test: true,
    },
  });

  const allSchools = [...testSchools, independent];
  const coachesData = [];

  for (const school of allSchools) {
    if (coachesData.length >= COACH_LIMIT) break;

    let chance = 0;
    switch (school.level) {
      case 'Elementary': chance = 0.1; break;
      case 'Middle': chance = 0.5; break;
      case 'High School': chance = 0.8; break;
      default: chance = 0.3; break;
    }

    if (Math.random() > chance) continue;

    const numCoaches = faker.number.int({ min: 1, max: 4 });
    for (let i = 0; i < numCoaches && coachesData.length < COACH_LIMIT; i++) {
      const first = faker.person.firstName();
      const last = faker.person.lastName();
      const email = faker.internet.email(first, last).toLowerCase();

      const exists = await prisma.user.findUnique({ where: { email } });
      if (exists) continue;

      coachesData.push({
        username: faker.internet.userName(first, last).toLowerCase().slice(0, 100),
        first_name: first,
        last_name: last,
        full_name: `${first} ${last}`,
        email,
        password: faker.internet.password().slice(0, 255),
        roles: [Role.Coach],
        sex: faker.helpers.arrayElement(['male', 'female']),
        data_source: 'seed',
        schoolId: school.id,
        device_token: faker.string.uuid(),
        phone_number: faker.phone.number(),
        profile_picture_url: faker.image.avatar().slice(0, 511),
        flags: { onboardingCompleted: faker.datatype.boolean() },
        is_test: true,
      });
    }
  }

  if (!coachesData.length) {
    console.log('ℹ️ No coaches to seed based on level probabilities.');
    return;
  }

  const created = await prisma.user.createMany({
    data: coachesData,
    skipDuplicates: true,
  });

  console.log(`✅ Created ${created.count} coach users.`);

  const coaches = await prisma.user.findMany({
    where: { roles: { has: Role.Coach }, is_test: true, data_source: 'seed' },
  });

  let teamCreates = 0;
  let teamLinks = 0;

  for (const coach of coaches) {
    const teamCount = faker.number.int({ min: 1, max: 3 });

    for (let i = 0; i < teamCount; i++) {
      let team = await prisma.teamClub.findFirst({
        where: { is_test: true, schoolId: coach.schoolId },
      });

      if (!team) {
        const suffix = faker.helpers.arrayElement(teamSuffixes);
        const teamName = `${faker.helpers.slugify(coach.full_name).replace(/[-_]+/g, ' ')} ${suffix}`;
        team = await prisma.teamClub.create({
          data: {
            name: teamName,
            is_test: true,
            schoolId: coach.schoolId,
            created_at: new Date(),
            updated_at: new Date(),
          },
        });
        teamCreates++;
      }

      const existingLink = await prisma.teamCoach.findFirst({
        where: { coachId: coach.id, teamId: team.id },
      });

      if (!existingLink) {
        await prisma.teamCoach.create({
          data: {
            coachId: coach.id,
            teamId: team.id,
            is_test: true,
            assigned_at: new Date(),
          },
        });
        teamLinks++;
      }
    }
  }

  console.log(`🎉 Seeded coaches with teams.`);
  console.log(`🧾 Teams created: ${teamCreates}, coach-team links added: ${teamLinks}`);
}

seedCoaches()
  .then(() => {
    console.log('✅ Coaches seeding completed.');
    prisma.$disconnect();
  })
  .catch((err) => {
    console.error('❌ seedCoaches error:', err);
    prisma.$disconnect();
    process.exit(1);
  });
