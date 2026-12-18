import crypto from 'node:crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { FastifyReply } from 'fastify';
import type { UserRole } from '@ielts/db';
import { env, isProd } from '../config/env.js';

export const ACCESS_COOKIE_NAME = 'ielts_access_token';
export const REFRESH_COOKIE_NAME = 'ielts_refresh_token';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  const options: SignOptions = {
    expiresIn: env.JWT_ACCESS_TTL as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, options);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
}

export function generateRefreshTokenRaw(): string {
  return crypto.randomBytes(48).toString('base64url');
}

export function hashRefreshToken(rawToken: string): string {
  return crypto
    .createHmac('sha256', env.JWT_REFRESH_SECRET)
    .update(rawToken)
    .digest('hex');
}

export function getRefreshExpiresAt(): Date {
  const match = /^(\d+)([dhm])$/.exec(env.JWT_REFRESH_TTL);
  const amount = match ? Number(match[1]) : 30;
  const unit = match ? match[2] : 'd';

  const msMultiplier =
    unit === 'd' ? 86_400_000 : unit === 'h' ? 3_600_000 : 60_000;

  return new Date(Date.now() + amount * msMultiplier);
}

export function setAuthCookies(
  reply: FastifyReply,
  accessToken: string,
  refreshToken: string
): void {
  const sameSite = isProd ? 'none' : 'lax';
  reply
    .setCookie(ACCESS_COOKIE_NAME, accessToken, {
      httpOnly: true,
      secure: isProd,
      sameSite,
      path: '/',
      maxAge: 60 * 15,
    })
    .setCookie(REFRESH_COOKIE_NAME, refreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite,
      path: '/api/auth',
      maxAge: 60 * 60 * 24 * 30,
    });
}

export function clearAuthCookies(reply: FastifyReply): void {
  const sameSite = isProd ? 'none' : 'lax';
  reply
    .clearCookie(ACCESS_COOKIE_NAME, {
      httpOnly: true,
      secure: isProd,
      sameSite,
      path: '/',
    })
    .clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      secure: isProd,
      sameSite,
      path: '/api/auth',
    });
}
