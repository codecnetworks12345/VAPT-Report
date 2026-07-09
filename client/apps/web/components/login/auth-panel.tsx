'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { ROLE_LABELS, type Role } from '@cyberops/types';
import { ROLE_META, TIER_CLASSES } from '@/lib/role-meta';
import { SliderCaptcha, type SliderSolution } from './slider-captcha';
import { ApiError } from '@/lib/api/client';
import { fetchCaptchaChallenge, verifyCaptcha } from '@/lib/api/auth';
import { validateLoginForm, type LoginFieldErrors } from '@/lib/validation/login';
import { cn } from '@/lib/utils';

export interface SubmitCredentials {
  email: string;
  password: string;
  captchaToken: string;
}

interface AuthPanelProps {
  role: Role;
  onSubmit: (credentials: SubmitCredentials) => Promise<void> | void;
  onChangeRole: () => void;
}

type CaptchaState =
  | { phase: 'loading' }
  | { phase: 'ready'; challengeId: string }
  | { phase: 'verifying' }
  | { phase: 'verified'; captchaToken: string }
  | { phase: 'error'; message: string };

export function AuthPanel({ role, onSubmit, onChangeRole }: AuthPanelProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<LoginFieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [captcha, setCaptcha] = useState<CaptchaState>({ phase: 'loading' });
  const [resetCounter, setResetCounter] = useState(0);
  const captchaRequestedRef = useRef(false);

  const meta = ROLE_META[role];
  const tier = TIER_CLASSES[meta.tier];

  const loadChallenge = useCallback(async () => {
    setCaptcha({ phase: 'loading' });
    try {
      const challenge = await fetchCaptchaChallenge();
      setCaptcha({ phase: 'ready', challengeId: challenge.challengeId });
    } catch (err) {
      setCaptcha({
        phase: 'error',
        message: err instanceof ApiError ? err.message : 'Could not load captcha',
      });
    }
  }, []);

  useEffect(() => {
    if (captchaRequestedRef.current) return;
    captchaRequestedRef.current = true;
    void loadChallenge();
  }, [loadChallenge]);

  async function handleCaptchaVerify(solution: SliderSolution) {
    if (captcha.phase !== 'ready' || !solution.reached) return;
    setCaptcha({ phase: 'verifying' });
    try {
      const { captchaToken } = await verifyCaptcha({
        challengeId: captcha.challengeId,
        dragMs: solution.dragMs,
        reached: solution.reached,
      });
      setCaptcha({ phase: 'verified', captchaToken });
    } catch (err) {
      setCaptcha({
        phase: 'error',
        message: err instanceof ApiError ? err.message : 'Captcha verification failed',
      });
    }
  }

  function handleCaptchaReset() {
    setResetCounter((n) => n + 1);
    void loadChallenge();
  }

  const captchaReady = captcha.phase === 'verified';
  const canSubmit = !!email && !!password && captchaReady && !submitting;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitError(null);

    const errors = validateLoginForm({ email: email.trim(), password });
    if (errors) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});

    if (captcha.phase !== 'verified') {
      setSubmitError('Please complete the captcha');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        email: email.trim().toLowerCase(),
        password,
        captchaToken: captcha.captchaToken,
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Sign in failed';
      setSubmitError(msg);
      setSubmitting(false);
      handleCaptchaReset();
    }
  }

  return (
    <div className="w-full max-w-md space-y-6 animate-fade-in">
      <header className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
            Step 2 of 2 &middot; credentials
          </p>
          <button
            type="button"
            onClick={onChangeRole}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3 w-3" /> change role
          </button>
        </div>

        <h1 className="font-serif text-4xl leading-[1.02] tracking-tight sm:text-5xl">
          Sign in to <em className="italic text-primary/90">continue.</em>
        </h1>

        <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/40 px-2.5 py-1 backdrop-blur">
          <span className={cn('h-1.5 w-1.5 rounded-full', tier.badge.split(' ')[0])} />
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            continuing as
          </span>
          <span className={cn('text-[11px] font-semibold', tier.text)}>
            {ROLE_LABELS[role]}
          </span>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        <Field
          icon={Mail}
          label="Email"
          error={formErrors.email}
          input={
            <input
              type="email"
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@codecnetworks.com"
              className="w-full bg-transparent text-sm placeholder:text-muted-foreground/50 focus:outline-none"
              disabled={submitting}
            />
          }
        />
        <Field
          icon={LockKeyhole}
          label="Password"
          error={formErrors.password}
          input={
            <>
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-transparent text-sm placeholder:text-muted-foreground/50 focus:outline-none"
                disabled={submitting}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="ml-2 rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </>
          }
        />

        <SliderCaptcha
          onVerify={handleCaptchaVerify}
          onReset={handleCaptchaReset}
          disabled={captcha.phase === 'loading' || captcha.phase === 'verifying' || submitting}
          resetSignal={resetCounter}
        />

        {captcha.phase === 'error' && (
          <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-destructive">
            <AlertCircle className="h-3 w-3" /> {captcha.message}
            <button
              type="button"
              onClick={handleCaptchaReset}
              className="ml-auto underline-offset-2 hover:underline"
            >
              retry
            </button>
          </p>
        )}

        {submitError && (
          <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className={cn(
            'group relative mt-1 flex w-full items-center justify-center gap-2 overflow-hidden rounded-lg px-4 py-3 text-sm font-semibold transition-all',
            canSubmit
              ? 'bg-foreground text-background shadow-glow hover:brightness-110 active:scale-[0.99]'
              : 'cursor-not-allowed bg-secondary/40 text-muted-foreground',
          )}
        >
          {submitting ? (
            <>
              <Spinner />
              <span className="font-mono text-xs uppercase tracking-[0.18em]">authenticating</span>
            </>
          ) : (
            <>
              <span>Sign in</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}

function Field({
  icon: Icon,
  label,
  input,
  error,
}: {
  icon: typeof Mail;
  label: string;
  input: React.ReactNode;
  error?: string;
}) {
  return (
    <div className="space-y-1">
      <label
        className={cn(
          'flex items-center gap-2.5 rounded-lg border bg-background/60 px-3 py-2.5 transition-colors focus-within:bg-background/80',
          error
            ? 'border-destructive/60 focus-within:border-destructive'
            : 'border-border/80 focus-within:border-primary/60',
        )}
      >
        <Icon className={cn('h-3.5 w-3.5 shrink-0', error ? 'text-destructive' : 'text-muted-foreground')} />
        <div className="flex flex-1 items-center">
          <span className="sr-only">{label}</span>
          {input}
        </div>
      </label>
      {error && (
        <p className="px-1 font-mono text-[10px] uppercase tracking-[0.16em] text-destructive">{error}</p>
      )}
    </div>
  );
}

function Spinner() {
  return (
    <span className="relative inline-flex h-3.5 w-3.5">
      <span className="absolute inset-0 rounded-full border-2 border-current opacity-25" />
      <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-current" />
    </span>
  );
}
