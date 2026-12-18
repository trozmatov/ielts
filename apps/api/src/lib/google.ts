import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env.js';

const client = env.GOOGLE_CLIENT_ID ? new OAuth2Client(env.GOOGLE_CLIENT_ID) : null;

export interface VerifiedGoogleUser {
  googleId: string;
  email: string;
  name: string | null;
}

export async function verifyGoogleIdToken(
  idToken: string
): Promise<VerifiedGoogleUser> {
  if (!client || !env.GOOGLE_CLIENT_ID) {
    throw new Error('GOOGLE_OAUTH_NOT_CONFIGURED');
  }

  const ticket = await client.verifyIdToken({
    idToken,
    audience: env.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();
  if (!payload || !payload.sub || !payload.email || !payload.email_verified) {
    throw new Error('GOOGLE_TOKEN_INVALID');
  }

  return {
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    name: payload.name ?? null,
  };
}
