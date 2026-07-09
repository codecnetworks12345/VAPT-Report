import { prisma } from '../config/prisma.js';
import { verifyPassword } from '../utils/password.js';
import { signAccessToken, signCaptchaToken, verifyCaptchaToken } from '../utils/jwt.js';
import { HttpError } from '../utils/httpError.js';
import { issueChallenge, consumeChallenge, type SolutionMetrics } from './captcha.store.js';
import type { LoginInput } from '../validations/auth.validation.js';
import type { AuthenticatedSession } from '../models/user.model.js';

export function startCaptchaChallenge() {
  const challenge = issueChallenge();
  return { challengeId: challenge.id, expiresAt: challenge.expiresAt };
}

export function verifyCaptchaSolution(challengeId: string, metrics: SolutionMetrics) {
  const result = consumeChallenge(challengeId, metrics);
  if (!result.ok) {
    throw HttpError.badRequest('Captcha verification failed', { reason: result.reason });
  }
  const captchaToken = signCaptchaToken({ challengeId, verified: true });
  return { captchaToken };
}

function assertCaptchaToken(captchaToken: string) {
  try {
    const claims = verifyCaptchaToken(captchaToken);
    if (!claims.verified) throw new Error('not verified');
  } catch {
    throw HttpError.unauthorized('Invalid or expired captcha');
  }
}

export async function loginWithCredentials(input: LoginInput): Promise<AuthenticatedSession> {
  assertCaptchaToken(input.captchaToken);

  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user || !user.isActive) {
    throw HttpError.unauthorized('Invalid email or password');
  }

  const ok = await verifyPassword(input.password, user.passwordHash);
  if (!ok) {
    throw HttpError.unauthorized('Invalid email or password');
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const accessToken = signAccessToken({
    sub: user.id,
    role: user.role,
    email: user.email,
  });

  return {
    accessToken,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    },
  };
}
