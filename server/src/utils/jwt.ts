import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';

export interface AccessTokenClaims {
  sub: string;
  role: string;
  email: string;
}

export interface CaptchaTokenClaims {
  challengeId: string;
  verified: true;
}

export function signAccessToken(claims: AccessTokenClaims): string {
  return jwt.sign(claims, env.JWT_ACCESS_SECRET, {
    expiresIn: env.ACCESS_TOKEN_TTL as SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): AccessTokenClaims {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenClaims;
}

export function signCaptchaToken(claims: CaptchaTokenClaims): string {
  return jwt.sign(claims, env.JWT_CAPTCHA_SECRET, {
    expiresIn: env.CAPTCHA_TOKEN_TTL as SignOptions['expiresIn'],
  });
}

export function verifyCaptchaToken(token: string): CaptchaTokenClaims {
  return jwt.verify(token, env.JWT_CAPTCHA_SECRET) as CaptchaTokenClaims;
}
