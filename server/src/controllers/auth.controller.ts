import type { Request, Response } from 'express';
import * as authService from '../services/auth.service.js';
import type { CaptchaVerifyInput, LoginInput } from '../validations/auth.validation.js';

export function getCaptchaChallenge(_req: Request, res: Response) {
  res.json(authService.startCaptchaChallenge());
}

export function verifyCaptcha(req: Request<unknown, unknown, CaptchaVerifyInput>, res: Response) {
  const { challengeId, dragMs, reached } = req.body;
  res.json(authService.verifyCaptchaSolution(challengeId, { dragMs, reached }));
}

export async function login(req: Request<unknown, unknown, LoginInput>, res: Response) {
  const result = await authService.loginWithCredentials(req.body);
  res.json(result);
}
