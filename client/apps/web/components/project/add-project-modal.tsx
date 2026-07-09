'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { ProjectStatus, ProjectType } from '@cyberops/types';
import { STATUS_LABEL, STATUS_LIFECYCLE_ORDER } from '@/lib/project-display';
import { DateField } from '@/components/ui/date-field';
import { type CreateProjectInput } from '@/lib/api/projects';
import { cn } from '@/lib/utils';

const PROJECT_TYPES: ProjectType[] = [
  'VAPT',
  'PT',
  'Config Review',
  'Compliance Audit',
  'Red Team Engagement',
  'Source Code Audit',
];

type FieldKey = 'code' | 'name' | 'type' | 'status' | 'targetEndDate';
type FieldErrors = Partial<Record<FieldKey, string>>;

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

interface AddProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (input: CreateProjectInput) => Promise<void>;
}

export function AddProjectModal({ open, onClose, onCreate }: AddProjectModalProps) {
  const [code, setCode] = useState(todayIso());
  const [name, setName] = useState('');
  const [type, setType] = useState<ProjectType>('VAPT');
  const [status, setStatus] = useState<ProjectStatus>('lead');
  const [targetEndDate, setTargetEndDate] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Reset the form whenever the modal is (re)opened.
  useEffect(() => {
    if (open) {
      setCode(todayIso());
      setName('');
      setType('VAPT');
      setStatus('lead');
      setTargetEndDate('');
      setErrors({});
      setSubmitError(null);
      setSubmitting(false);
    }
  }, [open]);

  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  function clearError(key: FieldKey) {
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  }

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    if (!code.trim()) next.code = 'Project code is required';
    if (!name.trim()) next.name = 'Project name is required';
    if (!targetEndDate) next.targetEndDate = 'Target end date is required';
    return next;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitError(null);
    setSubmitting(true);
    try {
      await onCreate({
        code: code.trim() || todayIso(),
        name: name.trim(),
        type,
        status,
        targetEndDate,
      });
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to save project');
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-project-title"
    >
      <div
        className="absolute inset-0 bg-background/80 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-lg rounded-lg border border-border bg-card p-6 shadow-glow animate-fade-in">
        <div className="mb-5 flex items-start justify-between">
          <div className="space-y-1">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              New project
            </p>
            <h2 id="add-project-title" className="text-lg font-semibold tracking-tight">
              Add project
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Field label="Project code" error={errors.code} hint="defaults to today">
            <input
              type="text"
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                clearError('code');
              }}
              className={inputClass(!!errors.code)}
            />
          </Field>

          <Field label="Project name" error={errors.name}>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearError('name');
              }}
              placeholder="e.g. Internet Banking VAPT"
              autoFocus
              className={inputClass(!!errors.name)}
            />
          </Field>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Type" error={errors.type}>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ProjectType)}
                className={inputClass(!!errors.type)}
              >
                {PROJECT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Status" error={errors.status}>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className={inputClass(!!errors.status)}
              >
                {STATUS_LIFECYCLE_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Target end date" error={errors.targetEndDate}>
            <DateField
              value={targetEndDate}
              onChange={(v) => {
                setTargetEndDate(v);
                clearError('targetEndDate');
              }}
              min={todayIso()}
              aria-label="Target end date"
            />
          </Field>

          {submitError && (
            <p className="rounded-md border border-severity-critical/40 bg-severity-critical/10 px-3 py-2 text-xs text-severity-critical">
              {submitError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-md border border-border bg-background/60 px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-md border border-primary/40 bg-primary/10 px-4 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Saving…' : 'Add project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function inputClass(invalid: boolean) {
  return cn(
    'w-full rounded-md border bg-background/60 px-3 py-2 text-sm text-foreground',
    'placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1',
    invalid
      ? 'border-severity-critical/60 focus:border-severity-critical focus:ring-severity-critical'
      : 'border-border focus:border-primary focus:ring-primary',
  );
}

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      {children}
      {error ? (
        <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-severity-critical">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground/70">
          {hint}
        </p>
      ) : null}
    </label>
  );
}
