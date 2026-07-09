import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { captchaVerifySchema, loginSchema } from '../validations/auth.validation.js';
import * as authController from '../controllers/auth.controller.js';

export const authRouter: Router = Router();

authRouter.get('/captcha/challenge', authController.getCaptchaChallenge);

authRouter.post(
  '/captcha/verify',
  validateBody(captchaVerifySchema),
  authController.verifyCaptcha,
);

authRouter.post('/login', validateBody(loginSchema), asyncHandler(authController.login));
