// File: compiled-seeds/seedTournaments.cjs

const { PrismaClient, NotificationType, RegistrationStatus, TournamentStatus, PaymentStatus, SubscriptionStatus } = require('@prisma/client');
const { faker } = require('@faker-js/faker');
const { v4: uuidv4 } = require('uuid');

const prisma = new PrismaClient();
const NOTIFICATION_CHANNELS = ['push', 'email', 'text'];

async function notify(tx, userId, type, message, tournamentId, channel, payload = {}) {
  await tx.notification.create({
    data: {
      userId,
      tournamentId,
      type,
      channel,
      message,
      payload,
      is_test: true,
    },
  });
}

function simulateScoreMeta(p1, p2) {
  const score1 = faker.number.int({ min: 0, max: 15 });
  const score2 = faker.number.int({ min: 0, max: 15 });
  const duration = faker.number.int({ min: 3, max: 6 });
  let win_method = 'Decision';
  let score_type = 'Regular';
  let winnerId;

  if (score1 === score2) {
    score_type = 'Sudden Victory';
    winnerId = faker.helpers.arrayElement([p1.id, p2.id]);
  } else {
    winnerId = score1 > score2 ? p1.id : p2.id;
    const margin = Math.abs(score1 - score2);
    if (score1 === 0 || score2 === 0) win_method = 'Pin';
    else if (margin >= 10) win_method = 'Tech Fall';
  }

  return { score1, score2, duration, win_method, score_type, winnerId };
}

function getDivisionFromAge(age) {
  if (age <= 6) return 'SixU';
  if (age <= 8) return 'EightU';
  if (age <= 10) return 'TenU';
  if (age <= 12) return 'TwelveU';
  if (age <= 18) return 'HighSchool';
  return 'Open';
}

function getRoundLabel(round, total) {
    if (total <= 2) return "Championship";
    if (total <= 4) return round === 1 ? "Semifinal" : "Championship";
    if (total <= 8) return ["Quarterfinal", "Semifinal", "Championship"][round - 1] || `Round ${round}`;
    if (total <= 16) return ["Round of 16", "Quarterfinal", "Semifinal", "Championship"][round - 1] || `Round ${round}`;
    return `Round ${round}`;
  }

  function getDoubleElimRoundLabel(round, isLosersBracket, total) {
    if (!isLosersBracket) {
      if (total <= 2) return "Championship";
      if (total <= 4) return round === 1 ? "Semifinal" : "Championship";
      if (total <= 8) return ["Quarterfinal", "Semifinal", "Championship"][round - 1] || `Round ${round}`;
      return `Round ${round}`;
    } else {
      return `Losers Round ${Math.ceil(round - 0.5)}`;
    }
  }
  
  

function groupByDivisionAndWeight(wrestlers) {
  const groups = {};
  for (const w of wrestlers) {
    const age = w.age || faker.number.int({ min: 6, max: 17 });
    const division = getDivisionFromAge(age);
    const weight = w.weight_class || 'Unknown';
    const key = `${division}-${weight}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push({ ...w, division, weight_class: weight });
  }
  return groups;
}

async function simulateSingleElim(tx, tournamentId, participants, startDate, endDate, numMats, division, weight_class) {
  let queue = [...participants].sort((a, b) => a.seedNumber - b.seedNumber);
  let round = 1;
  while (queue.length > 1) {
    const next = [];
    for (let i = 0; i < queue.length; i += 2) {
      const [p1, p2] = [queue[i], queue[i + 1]];
      if (!p2) {
        next.push(p1);
        continue;
      }
      const mat = Math.floor(i / 2) % numMats + 1;
      const scheduled = faker.date.between({ from: startDate, to: endDate });
      const { score1, score2, duration, win_method, score_type, winnerId } = simulateScoreMeta(p1, p2);
      const loserId = p1.id === winnerId ? p2.id : p1.id;

      const match = await tx.match.create({
        data: {
          tournamentId,
          scheduled_at: scheduled,
          competitor1Id: p1.id,
          competitor2Id: p2.id,
          winnerId,
          round,
          round_label: getRoundLabel(round, queue.length),
          matNumber: mat,
          division,
          weight_class,
          scoreCompetitor1: score1,
          scoreCompetitor2: score2,
          durationMinutes: duration,
          win_method,
          score_type,
          is_test: true,
        },
      });

      const payload = { matchId: match.id, round, matNumber: mat };
      for (const pid of [p1.id, p2.id]) {
        await notify(tx, pid, NotificationType.MATCH_START, `Match #${match.id} on mat ${mat} is starting.`, tournamentId, faker.helpers.arrayElement(NOTIFICATION_CHANNELS), payload);
      }
      await notify(tx, winnerId, NotificationType.MATCH_RESULT, `You won match #${match.id}!`, tournamentId, faker.helpers.arrayElement(NOTIFICATION_CHANNELS), payload);
      await notify(tx, loserId, NotificationType.MATCH_RESULT, `You lost match #${match.id}.`, tournamentId, faker.helpers.arrayElement(NOTIFICATION_CHANNELS), payload);

      next.push({ id: winnerId, seedNumber: p1.seedNumber });
    }
    queue = next;
    round++;
  }
}

async function simulateDoubleElim(tx, tournamentId, participants, startDate, endDate, numMats, division, weight_class) {
    const shuffle = (arr) => [...arr].sort(() => 0.5 - Math.random());
    const seeded = [...participants].sort((a, b) => a.seedNumber - b.seedNumber);
  
    let round = 1;
    let matCounter = 1;
    let losersBracket = [];
    let advanced = seeded;
  
    const getRoundLabel = (r) => {
      const labels = ['Round of 16', 'Quarterfinal', 'Semifinal', 'Final'];
      return labels[r - 1] || `Winners Round ${r}`;
    };
  
    const getConsoLabel = (r) => `Consolation Round ${r}`;
  
    while (advanced.length > 1 || losersBracket.length > 1) {
      const nextWinners = [];
      const nextLosers = [];
  
      for (let i = 0; i < advanced.length; i += 2) {
        const [p1, p2] = [advanced[i], advanced[i + 1]];
        if (!p2) {
          nextWinners.push(p1);
          continue;
        }
  
        const mat = (matCounter++ % numMats) + 1;
        const scheduled = faker.date.between({ from: startDate, to: endDate });
        const { score1, score2, duration, win_method, score_type, winnerId } = simulateScoreMeta(p1, p2);
        const loserId = p1.id === winnerId ? p2.id : p1.id;
  
        await tx.match.create({
          data: {
            tournamentId,
            scheduled_at: scheduled,
            competitor1Id: p1.id,
            competitor2Id: p2.id,
            winnerId,
            round,
            round_label: getRoundLabel(round),
            matNumber: mat,
            division,
            weight_class,
            scoreCompetitor1: score1,
            scoreCompetitor2: score2,
            durationMinutes: duration,
            win_method,
            score_type,
            is_test: true,
          },
        });
  
        nextWinners.push({ id: winnerId, seedNumber: p1.seedNumber });
        losersBracket.push({ id: loserId, seedNumber: p2.seedNumber });
      }
  
      if (losersBracket.length >= 2) {
        const shuffled = shuffle(losersBracket);
        for (let i = 0; i < shuffled.length; i += 2) {
          const [p1, p2] = [shuffled[i], shuffled[i + 1]];
          if (!p2) {
            nextLosers.push(p1);
            continue;
          }
  
          const mat = (matCounter++ % numMats) + 1;
          const scheduled = faker.date.between({ from: startDate, to: endDate });
          const { score1, score2, duration, win_method, score_type, winnerId } = simulateScoreMeta(p1, p2);
  
          await tx.match.create({
            data: {
              tournamentId,
              scheduled_at: scheduled,
              competitor1Id: p1.id,
              competitor2Id: p2.id,
              winnerId,
              round: round + 0.5,
              round_label: getConsoLabel(round),
              matNumber: mat,
              division,
              weight_class,
              scoreCompetitor1: score1,
              scoreCompetitor2: score2,
              durationMinutes: duration,
              win_method,
              score_type,
              is_test: true,
            },
          });
  
          nextLosers.push({ id: winnerId, seedNumber: p1.seedNumber });
        }
      }
  
      advanced = nextWinners;
      losersBracket = nextLosers;
      round++;
    }
  
    // True Final: winners bracket champ vs consolation champ
    if (advanced.length === 1 && losersBracket.length === 1) {
      const [p1] = advanced;
      const [p2] = losersBracket;
      const mat = (matCounter++ % numMats) + 1;
      const scheduled = faker.date.between({ from: startDate, to: endDate });
      const { score1, score2, duration, win_method, score_type, winnerId } = simulateScoreMeta(p1, p2);
  
      await tx.match.create({
        data: {
          tournamentId,
          scheduled_at: scheduled,
          competitor1Id: p1.id,
          competitor2Id: p2.id,
          winnerId,
          round,
          round_label: 'True Final',
          matNumber: mat,
          division,
          weight_class,
          scoreCompetitor1: score1,
          scoreCompetitor2: score2,
          durationMinutes: duration,
          win_method,
          score_type,
          is_test: true,
        },
      });
    }
  }
  
  
  async function simulatePoolElim(tx, tournamentId, participants, startDate, endDate, numMats, division, weight_class) {
    const half = Math.ceil(participants.length / 2);
    const prelimWinners = participants.slice(0, half);
    await simulateSingleElim(tx, tournamentId, prelimWinners, startDate, endDate, numMats, division, weight_class);
  }
  
  async function seedTournaments() {
    console.log('🔄 Starting tournament seeding...');
    await prisma.match.deleteMany({ where: { is_test: true } });
    await prisma.weighIn.deleteMany({ where: { is_test: true } });
    await prisma.notification.deleteMany({ where: { is_test: true } });
    await prisma.roleAssignment.deleteMany({ where: { is_test: true } });
    await prisma.tournamentRegistration.deleteMany({ where: { is_test: true } });
    await prisma.tournamentWrestler.deleteMany({ where: { is_test: true } }); // 🟡 this MUST be before deleting tournament
    await prisma.payment.deleteMany({ where: { tournament: { is_test: true } } });
    await prisma.subscription.deleteMany({
    where: {
        userId: {
        in: (await prisma.user.findMany({ where: { is_test: true }, select: { id: true } })).map(u => u.id),
        },
    },
    });
    await prisma.tournament.deleteMany({ where: { is_test: true } }); // ✅ only after all child records are gone

  
    console.log('🧹 Cleaned up test data.');
  
    const [coaches, wrestlers, sports, types, brackets] = await Promise.all([
      prisma.user.findMany({ where: { roles: { has: 'Coach' }, is_test: true } }),
      prisma.user.findMany({ where: { roles: { has: 'Wrestler' }, is_test: true } }),
      prisma.sport.findMany({ where: { is_test: true } }),
      prisma.tournamentType.findMany({ where: { is_test: true } }),
      prisma.bracketStructure.findMany({ where: { is_test: true } }),
    ]);
  
    const bracketDistribution = {
      'Single Elimination': 0.6,
      'Double Elimination': 0.2,
      'Pool + Elimination': 0.2,
    };
  
    for (let i = 0; i < 30; i++) {
        const bracketName = faker.helpers.weightedArrayElement([
            { value: 'Single Elimination', weight: 60 },
            { value: 'Double Elimination', weight: 25 },
            { value: 'Pool + Elimination', weight: 15 },
          ]);
          const bracket = brackets.find(b => b.name === bracketName);
          const type = faker.helpers.arrayElement(types);
          const sport = faker.helpers.arrayElement(sports);
          const organizer = faker.helpers.arrayElement(coaches);
          const suffix = faker.helpers.arrayElement(['Invitational', 'Classic', 'Open', 'Championship']);
          const city = faker.location.city();
          const state = faker.location.state({ abbreviated: true });
          const zip = faker.location.zipCode();
          const street = faker.location.streetAddress();
          const country = 'USA';
          const venue = `${faker.company.name()} Gym`;
        
          const name = `${city} ${suffix}`;
          const isCompleted = Math.random() < 0.4;
          const start = isCompleted
            ? faker.date.recent({ days: faker.number.int({ min: 5, max: 30 }) })
            : Math.random() < 0.5
              ? faker.date.soon({ days: 5 })
              : faker.date.soon({ days: faker.number.int({ min: 10, max: 60 }) });
          const end = faker.date.soon({ days: faker.number.int({ min: 1, max: 3 }), refDate: start });
        
          const slugDate = `${start.getFullYear()}-${(start.getMonth() + 1)
            .toString()
            .padStart(2, '0')}-${start.getDate().toString().padStart(2, '0')}`;
          const slug = faker.helpers.slugify(`${name}-${slugDate}`).toLowerCase();
          const mats = faker.number.int({ min: 2, max: 6 });
          const entryFee = faker.number.int({ min: 1500, max: 5000 });
          const maxParticipants = faker.number.int({ min: 100, max: 300 });
        
          const affiliationType = faker.helpers.arrayElement(['OPEN', 'SCHOOL', 'CLUB']);
          let affiliationId = null;
        
          if (affiliationType !== 'OPEN') {
            const affiliationPool =
              affiliationType === 'SCHOOL'
                ? await prisma.school.findMany({ where: { is_test: true }, take: 1 })
                : await prisma.teamClub.findMany({ where: { is_test: true }, take: 1 });
        
            if (affiliationPool.length > 0) {
              affiliationId = affiliationPool[0].id;
            }
          }
        
          const tournament = await prisma.tournament.create({
            data: {
              name,
              slug,
              description: faker.lorem.sentence(),
              date: start,
              registration_deadline: new Date(start.getTime() - 2 * 86400000),
              status: isCompleted ? 'COMPLETED' : 'UPCOMING',
              sportId: sport.id,
              typeId: type.id,
              bracketId: bracket.id,
              organizerId: organizer.id,
              created_by: organizer.id,
              updated_by: organizer.id,
              is_test: true,
              max_participants: maxParticipants,
              num_mats: mats,
              city,
              state,
              zip,
              country,
              street,
              location_venue: venue,
              entry_fee: entryFee,
              source: suffix === 'Invitational' ? 'invitation' : 'seed',
              flags: { invitation: suffix === 'Invitational' },
              affiliationType,
              affiliationId,
            },
          });
  
      const selectedWrestlers = faker.helpers.arrayElements(wrestlers, faker.number.int({ min: 50, max: 200 }));
      let seedCounter = 1;
  
      for (const wrestler of selectedWrestlers) {
        await prisma.tournamentRegistration.create({
          data: {
            tournamentId: tournament.id,
            userId: wrestler.id,
            feePaid: true,
            status: RegistrationStatus.PAID,
            registered_at: new Date(),
            is_test: true,
          },
        });
  
        await prisma.tournamentWrestler.create({
          data: {
            tournamentId: tournament.id,
            userId: wrestler.id,
            seedNumber: seedCounter++,
            division: getDivisionFromAge(wrestler.age),
            checked_in: true,
            registered_at: new Date(),
          },
        });
  
        const declaredWeight = parseInt(wrestler.weight_class || '130', 10);
        let actualWeight = declaredWeight;
        if (Math.random() < 0.15) {
          actualWeight += faker.number.int({ min: 1, max: 5 });
        }
  
        await prisma.weighIn.create({
          data: {
            userId: wrestler.id,
            tournamentId: tournament.id,
            weight: actualWeight,
            attemptNumber: 1,
            station: 'A',
            recorded_at: new Date(),
          },
        });
      }
  
      const divisionWeightGroups = groupByDivisionAndWeight(selectedWrestlers.map((w, idx) => ({
        id: w.id,
        weight_class: w.weight_class,
        age: w.age,
        seedNumber: idx + 1,
      })));
  
      for (const key in divisionWeightGroups) {
        const group = divisionWeightGroups[key];
        const [sample] = group;
        if (group.length < 2) continue;
  
        if (bracketName === 'Single Elimination') {
          await simulateSingleElim(prisma, tournament.id, group, start, end, mats, sample.division, sample.weight_class);
        } else if (bracketName === 'Double Elimination') {
          await simulateDoubleElim(prisma, tournament.id, group, start, end, mats, sample.division, sample.weight_class);
        } else if (bracketName === 'Pool + Elimination') {
          await simulatePoolElim(prisma, tournament.id, group, start, end, mats, sample.division, sample.weight_class);
        }
      }
  
      await prisma.payment.create({
        data: {
          stripe_charge: uuidv4(),
          amount: 5000,
          currency: 'USD',
          status: PaymentStatus.SUCCEEDED,
          userId: organizer.id,
          tournamentId: tournament.id,
          created_at: new Date(),
        },
      });
  
      await prisma.subscription.create({
        data: {
          stripe_subscription: uuidv4(),
          status: SubscriptionStatus.ACTIVE,
          userId: organizer.id,
          created_at: new Date(),
          updated_at: new Date(),
        },
      });
  
      console.log(`📦 Created ${tournament.name} with ${selectedWrestlers.length} wrestlers.`);
    }
  
    console.log('✅ Tournament seeding completed.');
  }
  
  seedTournaments().catch((err) => {
    console.error('❌ Tournament seeding error:', err);
    prisma.$disconnect();
    process.exit(1);
  });
  




