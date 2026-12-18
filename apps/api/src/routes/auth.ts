import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { prisma, type User } from '@ielts/db';
import {
  googleAuthSchema,
  loginSchema,
  registerSchema,
} from '@ielts/shared';
import { hashPassword, verifyPassword } from '../lib/password.js';
import {
  REFRESH_COOKIE_NAME,
  clearAuthCookies,
  generateRefreshTokenRaw,
  getRefreshExpiresAt,
  hashRefreshToken,
  setAuthCookies,
  signAccessToken,
} from '../lib/jwt.js';
import { verifyGoogleIdToken } from '../lib/google.js';
import { toPublicUser } from '../lib/userMapper.js';
import { authenticate } from '../plugins/auth.js';

async function issueSessionForUser(
  user: User,
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  });

  const rawRefresh = generateRefreshTokenRaw();
  const tokenHash = hashRefreshToken(rawRefresh);

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash,
      userAgent: request.headers['user-agent']?.slice(0, 250) ?? null,
      ipAddress: request.ip ?? null,
      expiresAt: getRefreshExpiresAt(),
    },
  });

  setAuthCookies(reply, accessToken, rawRefresh);
}

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.post('/api/auth/register', async (request, reply) => {
    const input = registerSchema.parse(request.body);

    const existing = await prisma.user.findUnique({
      where: { email: input.email },
    });

    if (existing) {
      return reply.status(409).send({
        error: 'EMAIL_EXISTS',
        message: "Bu email allaqachon ro'yxatdan o'tgan",
      });
    }

    const passwordHash = await hashPassword(input.password);

    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        name: input.name ?? null,
        streak: { create: {} },
      },
    });

    await issueSessionForUser(user, request, reply);

    return reply.status(201).send({ user: toPublicUser(user) });
  });

  app.post('/api/auth/login', async (request, reply) => {
    const input = loginSchema.parse(request.body);

    const user = await prisma.user.findUnique({
      where: { email: input.email },
    });

    if (!user || !user.passwordHash) {
      return reply.status(401).send({
        error: 'INVALID_CREDENTIALS',
        message: "Email yoki parol noto'g'ri",
      });
    }

    const isValid = await verifyPassword(input.password, user.passwordHash);
    if (!isValid) {
      return reply.status(401).send({
        error: 'INVALID_CREDENTIALS',
        message: "Email yoki parol noto'g'ri",
      });
    }

    await issueSessionForUser(user, request, reply);

    return reply.send({ user: toPublicUser(user) });
  });

  app.post('/api/auth/google', async (request, reply) => {
    const input = googleAuthSchema.parse(request.body);

    let googleUser;
    try {
      googleUser = await verifyGoogleIdToken(input.idToken);
    } catch (err) {
      const code = err instanceof Error ? err.message : 'GOOGLE_AUTH_FAILED';
      if (code === 'GOOGLE_OAUTH_NOT_CONFIGURED') {
        return reply.status(503).send({
          error: 'GOOGLE_NOT_CONFIGURED',
          message: 'Google orqali kirish serverda sozlanmagan',
        });
      }
      return reply.status(401).send({
        error: 'INVALID_GOOGLE_TOKEN',
        message: 'Google hisobini tasdiqlab bo‘lmadi',
      });
    }

    let user = await prisma.user.findFirst({
      where: {
        OR: [{ googleId: googleUser.googleId }, { email: googleUser.email }],
      },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: googleUser.email,
          googleId: googleUser.googleId,
          name: googleUser.name,
          streak: { create: {} },
        },
      });
    } else if (!user.googleId) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: googleUser.googleId,
          name: user.name ?? googleUser.name,
        },
      });
    }

    await issueSessionForUser(user, request, reply);

    return reply.send({ user: toPublicUser(user) });
  });

  app.post('/api/auth/refresh', async (request, reply) => {
    const rawRefresh = request.cookies[REFRESH_COOKIE_NAME];
    if (!rawRefresh) {
      clearAuthCookies(reply);
      return reply.status(401).send({
        error: 'NO_REFRESH_TOKEN',
        message: 'Qayta tizimga kiring',
      });
    }

    const tokenHash = hashRefreshToken(rawRefresh);
    const stored = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      clearAuthCookies(reply);
      return reply.status(401).send({
        error: 'INVALID_REFRESH_TOKEN',
        message: 'Sessiya yaroqsiz yoki muddati tugagan',
      });
    }

    await prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    await issueSessionForUser(stored.user, request, reply);

    return reply.send({ user: toPublicUser(stored.user) });
  });

  app.post('/api/auth/logout', async (request, reply) => {
    const rawRefresh = request.cookies[REFRESH_COOKIE_NAME];
    if (rawRefresh) {
      const tokenHash = hashRefreshToken(rawRefresh);
      await prisma.refreshToken.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    clearAuthCookies(reply);
    return reply.send({ ok: true });
  });

  app.get('/api/auth/me', { preHandler: [authenticate] }, async (request, reply) => {
    const user = await prisma.user.findUnique({
      where: { id: request.authUser!.sub },
    });

    if (!user) {
      clearAuthCookies(reply);
      return reply.status(404).send({
        error: 'USER_NOT_FOUND',
        message: 'Foydalanuvchi topilmadi',
      });
    }

    return reply.send({ user: toPublicUser(user) });
  });
}
