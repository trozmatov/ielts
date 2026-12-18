import type { FastifyInstance } from 'fastify';
import { SubmissionStatus, prisma } from '@ielts/db';
import { speakingSubmitSchema } from '@ielts/shared';
import { enqueueGradingJob } from '../lib/queue.js';
import { getSignedAudioUrl, uploadAudioBuffer } from '../lib/storage.js';
import { authenticate } from '../plugins/auth.js';

export async function speakingRoutes(app: FastifyInstance): Promise<void> {
  app.post(
    '/api/speaking/submit',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const body = speakingSubmitSchema.parse(request.body);
      const userId = request.authUser!.sub;

      const ext = body.mimeType.includes('wav')
        ? 'wav'
        : body.mimeType.includes('mp3')
          ? 'mp3'
          : 'webm';
      const audioKey = body.audioBase64
        ? `speaking/${userId}-${Date.now()}.${ext}`
        : `demo/speaking-${Date.now()}.webm`;

      if (body.audioBase64) {
        const cleanB64 = body.audioBase64.replace(/^data:audio\/[^;]+;base64,/, '');
        const buffer = Buffer.from(cleanB64, 'base64');
        await uploadAudioBuffer(audioKey, buffer, body.mimeType);
      }

      const submission = await prisma.speakingSubmission.create({
        data: {
          userId,
          contentItemId: body.contentItemId ?? null,
          part: body.part,
          audioKey,
          durationSec: body.durationSec,
          transcript: body.transcriptFallback ?? null,
          status: SubmissionStatus.QUEUED,
        },
      });

      await enqueueGradingJob({
        kind: 'speaking',
        submissionId: submission.id,
      }).catch(() => false);

      return reply.status(202).send({ submission });
    }
  );

  app.get(
    '/api/speaking/submissions/:id',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const submission = await prisma.speakingSubmission.findFirst({
        where: { id, userId: request.authUser!.sub },
      });

      if (!submission) {
        return reply.status(404).send({
          error: 'SUBMISSION_NOT_FOUND',
          message: 'Speaking javobi topilmadi',
        });
      }

      const audioUrl =
        submission.audioKey && !submission.audioKey.startsWith('demo/')
          ? await getSignedAudioUrl(submission.audioKey).catch(() => null)
          : null;

      return reply.send({ submission: { ...submission, audioUrl } });
    }
  );

  app.get(
    '/api/speaking/submissions',
    { preHandler: [authenticate] },
    async (request, reply) => {
      const submissions = await prisma.speakingSubmission.findMany({
        where: { userId: request.authUser!.sub },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });
      return reply.send({ submissions });
    }
  );
}
