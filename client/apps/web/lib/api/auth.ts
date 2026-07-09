import type { Role } from '@cyberops/types';
import { apiFetch } from './client';

export interface CaptchaChallenge {
  challengeId: string;
  expiresAt: number;
}

export interface CaptchaToken {
  captchaToken: string;
}

export interface CaptchaSolution {
  challengeId: string;
  dragMs: number;
  reached: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
  captchaToken: string;
}

export interface LoginResponse {
  accessToken: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    role: Role;
  };
}

export function fetchCaptchaChallenge() {
  return apiFetch<CaptchaChallenge>('/api/auth/captcha/challenge');
}

export function verifyCaptcha(solution: CaptchaSolution) {
  return apiFetch<CaptchaToken>('/api/auth/captcha/verify', {
    method: 'POST',
    body: JSON.stringify(solution),
  });
}

export function login(request: LoginRequest) {
  return apiFetch<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(request),
  });
}
