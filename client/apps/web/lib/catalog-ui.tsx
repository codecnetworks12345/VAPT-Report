'use client';

/**
 * Shared presentational building blocks for the Assessment-catalog admin pages
 * (Assessment details / Tools / Team). Centralises the look so the three pages
 * share one visual language, and provides the HTML→plain-text renderer used for
 * Summary / Objective / Approach (the real records store these as rich-text
 * HTML, but the catalog UI always shows clean, readable text).
 */

import { useState, type ComponentType, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, type LucideProps } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ─────────────────────────── HTML → text ─────────────────────────── */

/**
 * Convert possibly-HTML content into clean plain text. Block-level tags become
 * line breaks and list items get a bullet, so structure survives as text; all
 * remaining tags are stripped and HTML entities decoded. Safe on the server
 * (regex entity fallback) and in the browser (uses the DOM to decode).
 */
export function htmlToText(input: string | null | undefined): string {
  if (!input) return '';
  // Plain text with no markup — return as-is (cheap path).
  if (!/[<&]/.test(input)) return input.trim();

  let s = input;
  // List items → bullets (before the generic newline pass).
  s = s.replace(/<\s*li[^>]*>/gi, '• ');
  // Block boundaries → newlines.
  s = s.replace(/<\s*(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/ul|\/ol)\s*\/?>/gi, '\n');
  // Drop every remaining tag.
  s = s.replace(/<[^>]+>/g, '');

  // Decode entities.
  if (typeof document !== 'undefined') {
    const el = document.createElement('textarea');
    el.innerHTML = s;
    s = el.value;
  } else {
    s = s
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
  }

  // Tidy whitespace while preserving intentional line breaks.
  return s
    .replace(/[ \t]+/g, ' ')
    .replace(/[ \t]*\n[ \t]*/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Clean plain-text renderer with a two/four-line clamp + Read more toggle. */
export function RichClamp({
  text,
  clampLines = 4,
  className,
}: {
  text: string | null | undefined;
  clampLines?: 2 | 3 | 4;
  className?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const value = htmlToText(text);

  if (!value) return <span className="text-sm text-muted-foreground/40">—</span>;

  const clampable = value.length > 120 || value.split('\n').length > clampLines;
  const clampClass = clampLines === 2 ? 'line-clamp-2' : clampLines === 3 ? 'line-clamp-3' : 'line-clamp-4';

  return (
    <div className={className}>
      <p
        className={cn(
          'whitespace-pre-line text-[13px] leading-relaxed text-foreground/80',
          !expanded && clampClass,
        )}
      >
        {value}
      </p>
      {clampable && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1.5 text-[11px] font-semibold uppercase tracking-wide text-primary transition-colors hover:text-primary/80"
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}

/* ─────────────────────────── Page header ─────────────────────────── */

export function CatalogHeader({
  eyebrow,
  title,
  description,
  icon: Icon,
  actions,
  stats,
  back,
}: {
  eyebrow: string;
  title: string;
  description: string;
  icon: ComponentType<LucideProps>;
  actions?: ReactNode;
  stats?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="animate-fade-in space-y-4">
      {back && (
        <Link
          href={back.href}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> {back.label}
        </Link>
      )}
      <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-card via-card to-secondary/20 p-6 shadow-glow-sm">
        <div className="pointer-events-none absolute -right-20 -top-20 h-52 w-52 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-primary/30 bg-primary/10 text-primary shadow-inner-glow">
              <Icon className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-primary/80">
                {eyebrow}
              </p>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
              <p className="max-w-xl text-sm text-muted-foreground">{description}</p>
              {stats && <div className="flex flex-wrap gap-2 pt-1.5">{stats}</div>}
            </div>
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      </div>
    </div>
  );
}

export function StatChip({ value, label }: { value: ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/50 px-2.5 py-1 text-xs">
      <span className="font-semibold text-foreground">{value}</span>
      <span className="text-muted-foreground">{label}</span>
    </span>
  );
}

/* ─────────────────────────── Buttons ─────────────────────────── */

export const btnPrimary =
  'inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:brightness-110 hover:shadow-glow-sm disabled:cursor-not-allowed disabled:opacity-50';

export const btnGhost =
  'inline-flex items-center gap-1.5 rounded-lg border border-border bg-card/60 px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary/30 hover:bg-secondary/50';

export const iconBtn =
  'grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-primary';

export const iconBtnDanger =
  'grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-neon-red/10 hover:text-neon-red disabled:opacity-50';

/* ─────────────────────────── Badges ─────────────────────────── */

export function ToolSourceBadge({ source }: { source: string }) {
  const licensed = source.toLowerCase() === 'licensed';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
        licensed
          ? 'border-neon-amber/40 bg-neon-amber/10 text-neon-amber'
          : 'border-neon-green/40 bg-neon-green/10 text-neon-green',
      )}
    >
      <span
        className={cn('h-1.5 w-1.5 rounded-full', licensed ? 'bg-neon-amber' : 'bg-neon-green')}
      />
      {source}
    </span>
  );
}

export function YesNoBadge({ value }: { value: string }) {
  const yes = value.toLowerCase() === 'yes';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
        yes
          ? 'border-neon-green/40 bg-neon-green/10 text-neon-green'
          : 'border-border bg-secondary/40 text-muted-foreground',
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', yes ? 'bg-neon-green' : 'bg-muted-foreground/50')} />
      {yes ? 'Yes' : 'No'}
    </span>
  );
}

/* ─────────────────────────── Avatar ─────────────────────────── */

export function initials(name: string): string {
  const parts = name.replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  // Skip common honorifics when picking initials.
  const skip = new Set(['mr', 'mr.', 'ms', 'ms.', 'mrs', 'mrs.', 'dr', 'dr.']);
  const useful = parts.filter((p) => !skip.has(p.toLowerCase()));
  const pick = useful.length ? useful : parts;
  const first = pick[0]?.[0] ?? '';
  const last = pick.length > 1 ? pick[pick.length - 1]?.[0] ?? '' : '';
  return (first + last).toUpperCase();
}

const AVATAR_TONES = [
  'bg-primary/15 text-primary',
  'bg-neon-green/15 text-neon-green',
  'bg-neon-violet/15 text-neon-violet',
  'bg-neon-amber/15 text-neon-amber',
  'bg-neon-pink/15 text-neon-pink',
];

export function Avatar({ name, className }: { name: string; className?: string }) {
  // Deterministic tone from the name so a person keeps the same colour.
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  const tone = AVATAR_TONES[hash % AVATAR_TONES.length];
  return (
    <span
      className={cn(
        'grid h-9 w-9 shrink-0 place-items-center rounded-full text-[11px] font-semibold',
        tone,
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
