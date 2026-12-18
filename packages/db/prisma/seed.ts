import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminPasswordHash = await bcrypt.hash('Admin12345!', 12);
  const studentPasswordHash = await bcrypt.hash('Student12345!', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@ielts.uz' },
    update: {
      role: UserRole.ADMIN,
      onboardingCompleted: true,
    },
    create: {
      email: 'admin@ielts.uz',
      passwordHash: adminPasswordHash,
      role: UserRole.ADMIN,
      name: 'Platforma Admini',
      targetBand: 8.0,
      dailyMinutes: 30,
      interests: ['education', 'technology'],
      onboardingCompleted: true,
      settings: {
        darkMode: false,
        largeFont: false,
        liteMode: false,
      },
    },
  });

  await prisma.streak.upsert({
    where: { userId: admin.id },
    update: {},
    create: { userId: admin.id },
  });

  const student = await prisma.user.upsert({
    where: { email: 'student@ielts.uz' },
    update: {},
    create: {
      email: 'student@ielts.uz',
      passwordHash: studentPasswordHash,
      role: UserRole.STUDENT,
      name: 'Azizbek',
      targetBand: 7.0,
      dailyMinutes: 20,
      interests: ['technology', 'science', 'environment'],
      onboardingCompleted: true,
      estimatedBands: {
        listening: 5.5,
        reading: 6.0,
        writing: 5.5,
        speaking: 5.5,
        overall: 5.5,
      },
      xp: 120,
      level: 2,
      settings: {
        darkMode: false,
        largeFont: false,
        liteMode: false,
      },
    },
  });

  await prisma.streak.upsert({
    where: { userId: student.id },
    update: {},
    create: {
      userId: student.id,
      currentStreak: 3,
      longestStreak: 5,
    },
  });

  console.log('Seed yakunlandi:', { admin: admin.email, student: student.email });
}

main()
  .catch((err) => {
    console.error('Seed xatoligi:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
