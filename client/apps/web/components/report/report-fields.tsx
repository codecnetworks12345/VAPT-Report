'use client';

import { Trash2 } from 'lucide-react';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { SectionSaveButton } from '@/components/report/section-save-button';
import type { SaveState } from '@/lib/reports/use-report-persistence';
import { cn } from '@/lib/utils';

/* ─────────── Option vocabularies shared by the section cards ─────────── */

export const SEVERITIES = ['Critical', 'High', 'Medium', 'Low', 'Informational'];
export const NEW_OR_REPEAT = ['New', 'Repeat'];
export const YES_NO = ['Yes', 'No'];
export const SOURCES = ['Open Source', 'Licensed'];
export const CRITICALITY = ['Critical', 'High', 'Medium', 'Low'];

/** Section header with an optional per-section save button on the right. */
export function CardSummary({
  title,
  onSave,
  saveState,
}: {
  title: React.ReactNode;
  onSave?: () => void;
  saveState?: SaveState;
}) {
  return (
    <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold">
      <span>{title}</span>
      {onSave && saveState && <SectionSaveButton state={saveState} onClick={onSave} />}
    </summary>
  );
}

/* ─────────── Field primitives ─────────── */

export function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
      <input type="text" value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-md border border-border bg-background/60 px-3 py-1.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" />
    </label>
  );
}

export function SelectField({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-md border border-border bg-background/60 px-3 py-1.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary">
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
}

export function TextArea({ label, value, onChange, rows = 3 }: { label: string; value: string; onChange: (v: string) => void; rows?: number }) {
  return (
    <label className="block">
      <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={rows} className="w-full resize-y rounded-md border border-border bg-background/60 px-3 py-1.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" />
    </label>
  );
}

/**
 * A labelled rich-text field. Reusable wrapper around `RichTextEditor` so any
 * report section can drop in a formatted-text field with one line. `compact`
 * gives a shorter editing surface for short fields (framework, activity type…).
 * The value is HTML; parents store/save it like any other string field.
 */
export function RichField({
  label,
  value,
  onChange,
  compact,
  placeholder,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (html: string) => void;
  compact?: boolean;
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <div className={compact ? 'rich-field-compact' : undefined}>
      <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <RichTextEditor
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
      />
    </div>
  );
}

export function InlineText({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <input
      type="text"
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-foreground/90 placeholder:text-muted-foreground/40 hover:border-border focus:border-primary focus:bg-background/60 focus:outline-none focus:ring-1 focus:ring-primary"
    />
  );
}

export function InlineSelect({
  value,
  options,
  onChange,
  placeholder,
  invalid,
}: {
  value: string;
  options: string[];
  onChange: (v: string) => void;
  placeholder?: string;
  invalid?: boolean;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        'w-full rounded border bg-transparent px-1.5 py-1 text-xs text-foreground/90 focus:bg-background/60 focus:outline-none focus:ring-1',
        invalid
          ? 'border-severity-critical/50 focus:border-severity-critical focus:ring-severity-critical'
          : 'border-transparent hover:border-border focus:border-primary focus:ring-primary',
      )}
    >
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

export function Th({ children, width }: { children?: React.ReactNode; width?: string }) {
  return (
    <th className="px-2 py-2 font-medium" style={width ? { minWidth: width, width } : undefined}>
      {children}
    </th>
  );
}

export function Td({ children }: { children: React.ReactNode }) {
  return <td className="px-1 py-1 align-top">{children}</td>;
}

export function DeleteRowBtn({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground/40 hover:bg-severity-critical/10 hover:text-severity-critical"
      title="Delete row"
    >
      <Trash2 className="h-3 w-3" />
    </button>
  );
}

export function severityToneClass(sev: string): string {
  switch (sev) {
    case 'Critical': return 'border-severity-critical/40 bg-severity-critical/10 text-severity-critical';
    case 'High': return 'border-severity-high/40 bg-severity-high/10 text-severity-high';
    case 'Medium': return 'border-severity-medium/40 bg-severity-medium/10 text-severity-medium';
    case 'Low': return 'border-severity-low/40 bg-severity-low/10 text-severity-low';
    default: return 'border-severity-info/40 bg-severity-info/10 text-severity-info';
  }
}
