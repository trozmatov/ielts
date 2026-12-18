import type { FastifyInstance } from 'fastify';
import { prisma } from '@ielts/db';
import { onboardingSchema, userSettingsSchema } from '@ielts/shared';
import { toPublicUser } from '../lib/userMapper.js';
import { authenticate } from '../plugins/auth.js';

export async function userRoutes(app: FastifyInstance): Promise<void> {
  app.patch(
    '/api/users/me/onboarding',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const input = onboardingSchema.parse(request.body);

      const user = await prisma.user.update({
        where: { id: request.authUser!.sub },
        data: {
          name: input.name,
          targetBand: input.targetBand,
          examDate: input.examDate ? new Date(input.examDate) : null,
          dailyMinutes: input.dailyMinutes,
          interests: input.interests,
          onboardingCompleted: true,
        },
      });

      return reply.send({ user: toPublicUser(user) });
    }
  );

  app.patch(
    '/api/users/me/settings',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const input = userSettingsSchema.parse(request.body);

      const user = await prisma.user.update({
        where: { id: request.authUser!.sub },
        data: {
          settings: input,
        },
      });

      return reply.send({ user: toPublicUser(user) });
    }
  );
}
