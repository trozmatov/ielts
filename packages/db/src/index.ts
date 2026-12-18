import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  __ieltsPrisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.__ieltsPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__ieltsPrisma = prisma;
}

export * from '@prisma/client';
