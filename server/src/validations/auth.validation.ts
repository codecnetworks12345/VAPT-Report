import { z } from 'zod';

export const captchaVerifySchema = z.object({
  challengeId: z.string().uuid(),
  dragMs: z.number().int().nonnegative(),
  reached: z.boolean(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(4, 'Password must be at least 4 characters').max(128),
  captchaToken: z.string().min(1, 'Captcha required'),
});

export type CaptchaVerifyInput = z.infer<typeof captchaVerifySchema>;
export type LoginInput = z.infer<typeof loginSchema>;
