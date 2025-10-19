import pkg from '@prisma/client';
const { PrismaClient } = pkg;

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
});
console.log('Prisma initialized with URL:', process.env.DATABASE_URL); // Debug
export default prisma;