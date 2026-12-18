import type { FastifyInstance } from 'fastify';
import { prisma } from '@ielts/db';
import { z } from 'zod';
import { env } from '../config/env.js';
import { authenticate } from '../plugins/auth.js';

const subscribeSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(10),
    auth: z.string().min(5),
  }),
  reminderTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .default('20:00'),
});

export async function pushRoutes(app: FastifyInstance): Promise<void> {
  app.get(
    '/api/push/vapid-public-key',
    { preHandler: [authenticate] },
    async (_request, reply) => {
      return reply.send({
        publicKey: env.VAPID_PUBLIC_KEY ?? null,
        enabled: Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY),
      });
    }
  );

  app.post(
    '/api/push/subscribe',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const body = subscribeSchema.parse(request.body);
      const userId = request.authUser!.sub;

      const sub = await prisma.pushSubscription.upsert({
        where: { endpoint: body.endpoint },
        update: {
          userId,
          p256dh: body.keys.p256dh,
          auth: body.keys.auth,
          reminderTime: body.reminderTime,
          isActive: true,
        },
        create: {
          userId,
          endpoint: body.endpoint,
          p256dh: body.keys.p256dh,
          auth: body.keys.auth,
          reminderTime: body.reminderTime,
          isActive: true,
        },
      });

      return reply.status(201).send({ subscription: sub });
    }
  );

  app.delete(
    '/api/push/unsubscribe',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const userId = request.authUser!.sub;
      await prisma.pushSubscription.updateMany({
        where: { userId, isActive: true },
        data: { isActive: false },
      });
      return reply.send({ ok: true });
    }
  );
}
