const { PrismaClient } = require('@prisma/client');
const { faker } = require('@faker-js/faker');
const { v4: uuidv4 } = require('uuid');

const prisma = new PrismaClient();

async function seedUsers(maxUsers = 2400) {
  console.log('🔄 Starting user seeding...');
  const trim = (val, max) => val.substring(0, max);
  const ops = [];

  // 🔐 Core Admins
  const admins = [
    { first: 'Sheldon', last: 'Williams', email: 'sheldon@smartwrestler.team' },
    { first: 'Baron', last: 'Smart', email: 'baron@smartwrestler.team' },
    { first: 'Kyla', last: 'Rensberger', email: 'kyla@smartwrestler.team' },
  ];

  for (const { first, last, email } of admins) {
    const uuid = uuidv4();
    ops.push(
      prisma.user.upsert({
        where: { email },
        update: {},
        create: {
          first_name: trim(first, 255),
          last_name: trim(last, 255),
          full_name: trim(`${first} ${last}`, 511),
          email: trim(email, 255),
          username: trim(faker.internet.userName(first, last).toLowerCase(), 100),
          password: 'admin123',
          phone_number: trim(faker.phone.number(), 20),
          profile_picture_url: trim(faker.image.avatar(), 511),
          device_token: uuid,
          roles: ['SuperAdmin'],
          data_source: 'seed',
          flags: { onboardingCompleted: true },
          is_test: true,
        },
      })
    );
  }

  const makeUsers = (count, role, prefix = null) =>
    Array.from({ length: count }).map((_, i) => {
      const first = faker.person.firstName();
      const last = faker.person.lastName();
      const email = prefix ? `${prefix}${i}@example.com` : faker.internet.email(first, last).toLowerCase();
      return {
        first_name: trim(first, 255),
        last_name: trim(last, 255),
        full_name: trim(`${first} ${last}`, 511),
        email: trim(email, 255),
        username: trim(faker.internet.userName(first, last).toLowerCase(), 100),
        password: 'password123',
        phone_number: trim(faker.phone.number(), 20),
        profile_picture_url: trim(faker.image.avatar(), 511),
        device_token: uuidv4(),
        roles: [role],
        data_source: 'seed',
        flags: { onboardingCompleted: faker.datatype.boolean() },
        is_test: true,
      };
    });

  // Bumped user volume based on wrestler scaling
  const parentCount = 1600;
  const refereeCount = 200;
  const staffCount = 300;
  const volunteerCount = 300;

  ops.push(prisma.user.createMany({ data: makeUsers(parentCount, 'Parent', 'parent'), skipDuplicates: true }));
  ops.push(prisma.user.createMany({ data: makeUsers(refereeCount, 'Referee', 'ref'), skipDuplicates: true }));
  ops.push(prisma.user.createMany({ data: makeUsers(staffCount, 'Staff', 'staff'), skipDuplicates: true }));
  ops.push(prisma.user.createMany({ data: makeUsers(volunteerCount, 'Volunteer', 'vol'), skipDuplicates: true }));

  const results = await prisma.$transaction(ops);
  const total = Array.isArray(results)
    ? results.reduce((sum, r) => sum + (r.count ?? 1), 0)
    : 0;

  console.log(`✅ Seeded or updated ${total} users.`);
  console.log(`👨‍👩‍👧 Parents: ${parentCount}, 🎓 Referees: ${refereeCount}, 🛠️ Staff: ${staffCount}, 🙋 Volunteers: ${volunteerCount}`);
}

if (require.main === module) {
  const limit = Number(process.argv[2]) || 2400;
  seedUsers(limit)
    .then(() => {
      console.log('🎉 User seeding completed.');
      prisma.$disconnect();
    })
    .catch((err) => {
      console.error('❌ User seeding error:', err);
      prisma.$disconnect();
      process.exit(1);
    });
}

module.exports = { seedUsers };
