import type { FastifyInstance } from 'fastify';
import { SubmissionStatus, prisma } from '@ielts/db';
import { writingSubmitSchema } from '@ielts/shared';
import { enqueueGradingJob } from '../lib/queue.js';
import { authenticate } from '../plugins/auth.js';

export async function writingRoutes(app: FastifyInstance): Promise<void> {
  app.post(
    '/api/writing/submit',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const body = writingSubmitSchema.parse(request.body);
      const userId = request.authUser!.sub;
      const wordCount = body.essayText.trim().split(/\s+/).filter(Boolean).length;

      const submission = await prisma.writingSubmission.create({
        data: {
          userId,
          contentItemId: body.contentItemId ?? null,
          taskType: body.taskType,
          essayText: body.essayText,
          wordCount,
          status: SubmissionStatus.QUEUED,
        },
      });

      await enqueueGradingJob({
        kind: 'writing',
        submissionId: submission.id,
      }).catch(() => false);

      return reply.status(202).send({ submission });
    }
  );

  app.get(
    '/api/writing/submissions/:id',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const submission = await prisma.writingSubmission.findFirst({
        where: { id, userId: request.authUser!.sub },
      });

      if (!submission) {
        return reply.status(404).send({
          error: 'SUBMISSION_NOT_FOUND',
          message: 'Writing javobi topilmadi',
        });
      }

      return reply.send({ submission });
    }
  );

  app.get(
    '/api/writing/submissions',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const submissions = await prisma.writingSubmission.findMany({
        where: { userId: request.authUser!.sub },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });
      return reply.send({ submissions });
    }
  );
}
