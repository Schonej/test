// File: server/scripts/seedHelpers/seedCleanup.ts
//#!/usr/bin/env node
import 'ts-node/register';
import { PrismaClient } from '../../prisma/generated/client/index';
const prisma = new PrismaClient();
async function cleanup() {
    console.log('🧹 Starting cleanup of seeded test data...');
    // Delete in correct dependency order
    await prisma.match.deleteMany({ where: { is_test: true } });
    await prisma.notification.deleteMany({ where: { is_test: true } });
    await prisma.roleAssignment.deleteMany({ where: { is_test: true } });
    await prisma.weighIn.deleteMany({ where: { is_test: true } });
    await prisma.tournamentRegistration.deleteMany({ where: { is_test: true } });
    await prisma.tournamentWrestler.deleteMany({ where: { is_test: true } });
    await prisma.tournament.deleteMany({ where: { is_test: true } });
    // Payments & subscriptions cleanup (all test or succeeded/active)
    await prisma.subscription.deleteMany({ where: {} });
    await prisma.payment.deleteMany({ where: {} });
    console.log('✅ Cleanup of seeded test data complete.');
}
async function main() {
    try {
        await cleanup();
    }
    catch (err) {
        console.error('❌ Error during cleanup:', err);
        process.exit(1);
    }
    finally {
        await prisma.$disconnect();
    }
}
// Only run main if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
    main();
}
