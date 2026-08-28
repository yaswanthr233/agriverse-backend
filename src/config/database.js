import { PrismaClient } from '@prisma/client';

// Global BigInt JSON serialization fix
BigInt.prototype.toJSON = function () {
  const intVal = Number(this);
  return intVal <= Number.MAX_SAFE_INTEGER ? intVal : this.toString();
};

export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

export async function connectDatabase() {
  try {
    await prisma.$connect();
    console.log('[database] Successfully connected to PostgreSQL / Supabase');
  } catch (error) {
    console.error('[database] Connection warning:', error.message);
  }
}

export async function disconnectDatabase() {
  await prisma.$disconnect();
}
