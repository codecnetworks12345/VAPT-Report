import { z } from 'zod';

export const loginFormSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Enter a valid email'),
  password: z
    .string()
    .min(4, 'Password must be at least 4 characters')
    .max(128, 'Password is too long'),
});

export type LoginFormInput = z.infer<typeof loginFormSchema>;
export type LoginFieldErrors = Partial<Record<keyof LoginFormInput, string>>;

export function validateLoginForm(input: LoginFormInput): LoginFieldErrors | null {
  const result = loginFormSchema.safeParse(input);
  if (result.success) return null;
  const flat = result.error.flatten().fieldErrors;
  const errors: LoginFieldErrors = {};
  if (flat.email?.[0]) errors.email = flat.email[0];
  if (flat.password?.[0]) errors.password = flat.password[0];
  return errors;
}
