'use client';

import { useEffect, useState } from 'react';
import { Mail, Pencil, Plus, ShieldAlert, Trash2, Users, X } from 'lucide-react';
import { hasCapability } from '@cyberops/types';
import { useCurrentSession } from '@/lib/session-context';
import {
  fetchTeamMembers,
  createTeamMember,
  updateTeamMember,
  deleteTeamMember,
  type ApiTeamMember,
  type TeamMemberInput,
} from '@/lib/api/team-members';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { cn } from '@/lib/utils';
import {
  Avatar,
  CatalogHeader,
  StatChip,
  YesNoBadge,
  btnPrimary,
  iconBtn,
  iconBtnDanger,
} from '@/lib/catalog-ui';

const YES_NO = ['Yes', 'No'];

interface Draft extends TeamMemberInput {
  id?: string;
}

/** Split a free-text qualifications string into individual chips. */
function splitQuals(value: string | null | undefined): string[] {
  if (!value) return [];
  return value
    .split(/[,;/]|\n/)
    .map((q) => q.trim())
    .filter(Boolean);
}

export default function TeamCatalogPage() {
  const { session } = useCurrentSession();
  const confirm = useConfirm();
  const role = session.role;

  if (!hasCapability(role, 'report:read')) return <Forbidden />;

  const [rows, setRows] = useState<ApiTeamMember[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchTeamMembers()
      .then((data) => {
        if (!cancelled) setRows(data);
      })
      .catch((err) => {
        if (!cancelled)
          setLoadError(err instanceof Error ? err.message : 'Failed to load team members');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function openAdd() {
    setEditing(null);
    setModalOpen(true);
  }
  function openEdit(row: ApiTeamMember) {
    setEditing({
      id: row.id,
      name: row.name,
      designation: row.designation ?? '',
      email: row.email ?? '',
      quals: row.quals ?? '',
      certInListed: row.certInListed ?? 'No',
    });
    setModalOpen(true);
  }

  async function handleSave(input: TeamMemberInput, id?: string) {
    if (id) {
      const updated = await updateTeamMember(id, input);
      setRows((prev) => prev.map((r) => (r.id === id ? updated : r)));
    } else {
      const created = await createTeamMember(input);
      setRows((prev) => [...prev, created]);
    }
  }

  async function handleDelete(row: ApiTeamMember) {
    await confirm({
      title: `Delete team member “${row.name}”?`,
      description:
        'They are removed from the catalog; reports that already list them keep their row.',
      confirmLabel: 'Delete',
      successMessage: 'Team member deleted',
      action: async () => {
        setDeletingId(row.id);
        try {
          await deleteTeamMember(row.id);
          setRows((prev) => prev.filter((r) => r.id !== row.id));
        } finally {
          setDeletingId(null);
        }
      },
    });
  }

  const certInCount = rows.filter((r) => (r.certInListed ?? 'No').toLowerCase() === 'yes').length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      <CatalogHeader
        eyebrow="Assessment Catalog"
        title="Team"
        description="Master list of auditors — add each person once, then pull them into any report's Auditing Team without re-typing."
        icon={Users}
        back={{ href: '/assessment-types', label: 'Assessment types' }}
        stats={
          <>
            <StatChip value={rows.length} label="members" />
            <StatChip value={certInCount} label="CERT-In listed" />
          </>
        }
        actions={
          <button type="button" onClick={openAdd} className={btnPrimary}>
            <Plus className="h-4 w-4" />
            Add team member
          </button>
        }
      />

      {loadError && (
        <p className="rounded-lg border border-neon-red/40 bg-neon-red/10 px-3.5 py-2.5 text-xs text-neon-red">
          {loadError}
        </p>
      )}

      {rows.length === 0 ? (
        <EmptyState onAdd={openAdd} />
      ) : (
        <div className="animate-fade-in overflow-hidden rounded-2xl border border-border bg-card/50">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/25 text-left font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-5 py-3 font-medium">Designation</th>
                  <th className="px-5 py-3 font-medium">Qualifications</th>
                  <th className="px-5 py-3 font-medium">CERT-In</th>
                  <th className="px-5 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {rows.map((row) => {
                  const quals = splitQuals(row.quals);
                  return (
                    <tr key={row.id} className="align-middle transition-colors hover:bg-secondary/15">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <Avatar name={row.name} />
                          <div className="min-w-0">
                            <p className="font-medium text-foreground">{row.name}</p>
                            {row.email ? (
                              <a
                                href={`mailto:${row.email}`}
                                className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-primary"
                              >
                                <Mail className="h-3 w-3" />
                                {row.email}
                              </a>
                            ) : (
                              <span className="text-xs text-muted-foreground/50">No email</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-foreground/80">{row.designation || '—'}</td>
                      <td className="max-w-sm px-5 py-3.5">
                        {quals.length ? (
                          <div className="flex flex-wrap gap-1">
                            {quals.map((q, i) => (
                              <span
                                key={i}
                                className="rounded-md border border-border bg-secondary/40 px-1.5 py-0.5 text-[11px] font-medium text-foreground/80"
                              >
                                {q}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-muted-foreground/50">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <YesNoBadge value={row.certInListed || 'No'} />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(row)}
                            aria-label={`Edit ${row.name}`}
                            title="Edit"
                            className={iconBtn}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(row)}
                            disabled={deletingId === row.id}
                            aria-label={`Delete ${row.name}`}
                            title="Delete"
                            className={iconBtnDanger}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <TeamMemberModal
        open={modalOpen}
        initial={editing}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
      />
    </div>
  );
}

function TeamMemberModal({
  open,
  initial,
  onClose,
  onSave,
}: {
  open: boolean;
  initial: Draft | null;
  onClose: () => void;
  onSave: (input: TeamMemberInput, id?: string) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('');
  const [email, setEmail] = useState('');
  const [quals, setQuals] = useState('');
  const [certInListed, setCertInListed] = useState('No');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(initial?.name ?? '');
    setDesignation(initial?.designation ?? '');
    setEmail(initial?.email ?? '');
    setQuals(initial?.quals ?? '');
    setCertInListed(initial?.certInListed ?? 'No');
    setError(null);
    setSubmitting(false);
  }, [open, initial]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Name is required');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSave(
        {
          name: name.trim(),
          designation: designation.trim() || undefined,
          email: email.trim() || undefined,
          quals: quals.trim() || undefined,
          certInListed,
        },
        initial?.id,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="absolute inset-0 animate-fade-in bg-background/80 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-lg animate-scale-in rounded-2xl border border-border bg-card p-6 shadow-glow">
        <div className="mb-5 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
              <Users className="h-5 w-5" />
            </span>
            <div className="space-y-0.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                {initial?.id ? 'Edit team member' : 'New team member'}
              </p>
              <h2 className="text-lg font-semibold tracking-tight">Team member</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <Field label="Name" required>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              placeholder="e.g. Mr. A Mittal"
              autoFocus
              className={inputClass(!!error && !name.trim())}
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Designation">
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g. Lead Auditor"
                className={inputClass(false)}
              />
            </Field>
            <Field label="Email">
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. amittal@codecnetworks.com"
                className={inputClass(false)}
              />
            </Field>
          </div>
          <Field label="Professional Qualifications / Certifications">
            <textarea
              value={quals}
              onChange={(e) => setQuals(e.target.value)}
              rows={3}
              placeholder="e.g. CISA, CEH, ISO 27001 LA…"
              className={inputClass(false)}
            />
          </Field>
          <Field label="Listed on CERT-In snapshot?">
            <select
              value={certInListed}
              onChange={(e) => setCertInListed(e.target.value)}
              className={inputClass(false)}
            >
              {YES_NO.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </Field>

          {error && (
            <p className="rounded-lg border border-neon-red/40 bg-neon-red/10 px-3 py-2 text-xs text-neon-red">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-border bg-background/60 px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-60"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={btnPrimary}>
              {submitting ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function inputClass(invalid: boolean) {
  return cn(
    'w-full rounded-lg border bg-background/60 px-3 py-2 text-sm text-foreground',
    'placeholder:text-muted-foreground/60 focus:outline-none focus:ring-1',
    invalid
      ? 'border-neon-red/60 focus:border-neon-red focus:ring-neon-red'
      : 'border-border focus:border-primary focus:ring-primary',
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
        {required && <span className="text-neon-red">*</span>}
      </span>
      {children}
    </label>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 py-16 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-xl bg-secondary/50 text-muted-foreground/60">
        <Users className="h-6 w-6" />
      </span>
      <p className="text-sm font-medium">No team members yet.</p>
      <p className="max-w-sm text-xs text-muted-foreground">
        Add auditors here once — then pull them into any report&apos;s Auditing Team.
      </p>
      <button type="button" onClick={onAdd} className={btnPrimary}>
        <Plus className="h-4 w-4" /> Add team member
      </button>
    </div>
  );
}

function Forbidden() {
  return (
    <div className="mx-auto max-w-2xl">
      <section className="flex items-start gap-3 rounded-2xl border border-neon-red/40 bg-neon-red/5 p-6">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-neon-red" />
        <div className="space-y-1 text-sm">
          <p className="font-semibold text-neon-red">Access restricted</p>
          <p className="text-muted-foreground">
            Your role doesn&apos;t hold the <code className="font-mono">report:read</code>{' '}
            capability.
          </p>
        </div>
      </section>
    </div>
  );
}
