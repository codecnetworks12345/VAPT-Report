'use client';

import { use, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ClipboardCheck, ListChecks, Loader2, ShieldAlert } from 'lucide-react';
import { hasCapability } from '@cyberops/types';
import { useCurrentSession } from '@/lib/session-context';
import {
  fetchAssessmentTypes,
  createAssessmentType,
  updateAssessmentType,
  deleteAssessmentType,
  type ApiAssessmentType,
} from '@/lib/api/assessment-types';
import {
  fetchAssessmentDetails,
  saveAssessmentDetail,
  contentFromDetail,
  EMPTY_ASSESSMENT_DETAIL_CONTENT,
  type ApiAssessmentDetail,
  type AssessmentDetailContent,
} from '@/lib/api/assessment-details';
import { AssessmentTypeListModal } from '@/components/assessment-type/assessment-type-list-modal';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { cn } from '@/lib/utils';

type TabKey = 'introduction' | 'methodology';

export default function AssessmentDetailFormPage({
  params,
}: {
  params: Promise<{ typeId: string }>;
}) {
  const { typeId } = use(params);
  const isNew = typeId === 'new';
  const router = useRouter();
  const { session } = useCurrentSession();
  const role = session.role;

  const [types, setTypes] = useState<ApiAssessmentType[]>([]);
  const [rows, setRows] = useState<ApiAssessmentDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [assessmentTypeId, setAssessmentTypeId] = useState(isNew ? '' : typeId);
  const [content, setContent] = useState<AssessmentDetailContent>(EMPTY_ASSESSMENT_DETAIL_CONTENT);
  const [tab, setTab] = useState<TabKey>('introduction');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [showTypeList, setShowTypeList] = useState(false);

  const set = (patch: Partial<AssessmentDetailContent>) =>
    setContent((c) => ({ ...c, ...patch }));

  const detailByTypeId = useMemo(() => {
    const map: Record<string, AssessmentDetailContent> = {};
    for (const r of rows) map[r.assessmentTypeId] = contentFromDetail(r);
    return map;
  }, [rows]);

  // Load types + details; in edit mode, seed the form from the saved row (once).
  const seededRef = useRef(false);
  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchAssessmentTypes(), fetchAssessmentDetails()])
      .then(([typeData, detailData]) => {
        if (cancelled) return;
        setTypes(typeData);
        setRows(detailData);
        if (!isNew && !seededRef.current) {
          seededRef.current = true;
          const existing = detailData.find((r) => r.assessmentTypeId === typeId);
          if (existing) setContent(contentFromDetail(existing));
        }
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : 'Failed to load assessment details');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isNew, typeId]);

  if (!hasCapability(role, 'report:read')) return <Forbidden />;

  const typeName =
    types.find((t) => t.id === assessmentTypeId)?.name ??
    rows.find((r) => r.assessmentTypeId === assessmentTypeId)?.assessmentType.name ??
    '';

  // Add mode: picking a type prefills its saved content (if any).
  function selectType(id: string) {
    setAssessmentTypeId(id);
    setContent(detailByTypeId[id] ?? EMPTY_ASSESSMENT_DETAIL_CONTENT);
  }

  async function handleCreateType(name: string, description?: string) {
    const created = await createAssessmentType(name, description);
    setTypes((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
    return created;
  }
  async function handleRenameType(id: string, name: string, description?: string) {
    const updated = await updateAssessmentType(id, name, description);
    setTypes((prev) =>
      prev.map((t) => (t.id === id ? updated : t)).sort((a, b) => a.name.localeCompare(b.name)),
    );
    return updated;
  }
  async function handleDeleteType(id: string) {
    await deleteAssessmentType(id);
    setTypes((prev) => prev.filter((t) => t.id !== id));
    if (id === assessmentTypeId) {
      setAssessmentTypeId('');
      setContent(EMPTY_ASSESSMENT_DETAIL_CONTENT);
    }
  }

  async function handleSave() {
    if (!assessmentTypeId) {
      setSaveError('Select a type of assessment');
      setTab('introduction');
      return;
    }
    setSaveError(null);
    setSaving(true);
    try {
      await saveAssessmentDetail({ assessmentTypeId, ...content });
      router.push('/assessment-types');
      router.refresh();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save assessment details');
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-sm text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 animate-fade-in">
      <header className="space-y-3">
        <Link
          href="/assessment-types"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Assessment Details
        </Link>
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            {isNew ? 'New assessment details' : 'Edit assessment details'}
          </p>
          <h1 className="flex items-center gap-2 text-3xl font-semibold tracking-tight">
            <ClipboardCheck className="h-7 w-7 text-primary" />
            {isNew ? 'Assessment details' : typeName || 'Assessment details'}
          </h1>
        </div>
      </header>

      {loadError && (
        <p className="rounded-md border border-severity-critical/40 bg-severity-critical/10 px-3 py-2 text-xs text-severity-critical">
          {loadError}
        </p>
      )}

      {/* Type of assessment — applies to both tabs. */}
      <div className="rounded-lg border border-border bg-card/40 p-5 backdrop-blur">
        <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          Type of assessment
        </span>
        {isNew ? (
          <div className="flex gap-2">
            {types.length > 0 ? (
              <select
                value={assessmentTypeId}
                onChange={(e) => selectType(e.target.value)}
                className={inputClass}
              >
                <option value="" disabled>
                  Select type of assessment…
                </option>
                {types.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                    {detailByTypeId[t.id] ? ' ✓' : ''}
                  </option>
                ))}
              </select>
            ) : (
              <p className="flex-1 rounded-md border border-dashed border-border px-3 py-2 text-sm text-muted-foreground">
                No types of assessment yet — add one from the list.
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowTypeList(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border bg-background/60 px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary/40"
            >
              <ListChecks className="h-3.5 w-3.5" /> List of assessment
            </button>
          </div>
        ) : (
          <input type="text" value={typeName} disabled className={inputClass} />
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-5 border-b border-border">
        <TabButton active={tab === 'introduction'} onClick={() => setTab('introduction')}>
          Introduction
        </TabButton>
        <TabButton active={tab === 'methodology'} onClick={() => setTab('methodology')}>
          Audit Methodology / Framework
        </TabButton>
      </div>

      {/* Each editor is keyed by its field so React never reuses a CKEditor
          instance across tabs/fields (which would leak one field's content
          into another). */}
      {tab === 'introduction' ? (
        <div className="space-y-5">
          <RichRow
            key="summary"
            label="Summary — {Client Name} & {Scope} fill in per report"
            value={content.summary}
            onChange={(v) => set({ summary: v })}
            placeholder="Introduction summary paragraph for this assessment type…"
          />
          <RichRow
            key="objective"
            label="Objective"
            value={content.objective}
            onChange={(v) => set({ objective: v })}
            placeholder="What this assessment aims to achieve…"
          />
          <RichRow
            key="approach"
            label="Approach"
            value={content.approach}
            onChange={(v) => set({ approach: v })}
            placeholder="How the assessment is carried out — methodology, phases, tools…"
          />
        </div>
      ) : (
        <div className="space-y-5">
          <RichRow
            key="framework"
            label="Audit Methodology / Framework"
            value={content.framework}
            onChange={(v) => set({ framework: v })}
            placeholder="e.g. OWASP MASVS, NIST 800-115, PTES…"
          />
          <RichRow
            key="activityType"
            label="Activity Type"
            value={content.activityType}
            onChange={(v) => set({ activityType: v })}
            placeholder="e.g. Non-Destructive Penetration Testing"
          />
          <RichRow
            key="auditApproach"
            label="Audit Approach (Box Testing model)"
            value={content.auditApproach}
            onChange={(v) => set({ auditApproach: v })}
            placeholder="e.g. Announced Grey Box Testing"
          />
          <RichRow
            key="scanningHtml"
            label="Scanning Methodology (page 11) — text, bullets & images"
            value={content.scanningHtml}
            onChange={(v) => set({ scanningHtml: v })}
            placeholder="Describe the scanning methodology — steps, tools, screenshots…"
          />
        </div>
      )}

      {saveError && (
        <p className="rounded-md border border-severity-critical/40 bg-severity-critical/10 px-3 py-2 text-xs text-severity-critical">
          {saveError}
        </p>
      )}

      {/* Sticky action bar */}
      <div className="sticky bottom-0 -mx-1 flex justify-end gap-2 border-t border-border/60 bg-background/80 px-1 py-4 backdrop-blur">
        <Link
          href="/assessment-types"
          className="rounded-md border border-border bg-background/60 px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          Cancel
        </Link>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-md border border-primary/40 bg-primary/10 px-5 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>

      <AssessmentTypeListModal
        open={showTypeList}
        types={types}
        detailByTypeId={detailByTypeId}
        onClose={() => setShowTypeList(false)}
        onCreate={handleCreateType}
        onRename={handleRenameType}
        onDelete={handleDeleteType}
      />
    </div>
  );
}

const inputClass = cn(
  'w-full rounded-md border border-border bg-background/60 px-3 py-2 text-sm text-foreground',
  'placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary',
  'disabled:cursor-not-allowed disabled:opacity-60',
);

/** A labelled rich-text (HTML) row. */
function RichRow({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <RichTextEditor value={value} onChange={onChange} placeholder={placeholder} />
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        '-mb-px border-b-2 px-1 pb-2 text-sm font-medium transition-colors',
        active
          ? 'border-primary text-foreground'
          : 'border-transparent text-muted-foreground hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}

function Forbidden() {
  return (
    <div className="mx-auto max-w-2xl">
      <section className="flex items-start gap-3 rounded-lg border border-severity-critical/40 bg-severity-critical/5 p-6">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-severity-critical" />
        <div className="space-y-1 text-sm">
          <p className="font-semibold text-severity-critical">Access restricted</p>
          <p className="text-muted-foreground">
            Your role doesn&apos;t hold the <code className="font-mono">report:read</code>{' '}
            capability.
          </p>
        </div>
      </section>
    </div>
  );
}
