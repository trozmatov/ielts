import type { FastifyReply, FastifyRequest } from 'fastify';
import { ACCESS_COOKIE_NAME, verifyAccessToken, type AccessTokenPayload } from '../lib/jwt.js';

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: AccessTokenPayload;
  }
}

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const token = request.cookies[ACCESS_COOKIE_NAME];
  if (!token) {
    return reply.status(401).send({
      error: 'UNAUTHORIZED',
      message: 'Tizimga kirish talab qilinadi',
    });
  }

  try {
    request.authUser = verifyAccessToken(token);
  } catch {
    return reply.status(401).send({
      error: 'TOKEN_EXPIRED',
      message: 'Sessiya muddati tugadi',
    });
  }
}

export async function requireAdmin(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  await authenticate(request, reply);
  if (reply.sent) return;

  if (request.authUser?.role !== 'ADMIN') {
    return reply.status(403).send({
      error: 'FORBIDDEN',
      message: 'Ushbu amal faqat administratorlar uchun',
    });
  }
}
