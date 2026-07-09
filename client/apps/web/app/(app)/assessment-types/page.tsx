'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ClipboardCheck,
  FileText,
  ListChecks,
  Pencil,
  Plus,
  ShieldAlert,
  Target,
  Trash2,
  Users,
  Wrench,
  type LucideProps,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { hasCapability } from '@cyberops/types';
import { useCurrentSession } from '@/lib/session-context';
import { fetchAssessmentTypes, type ApiAssessmentType } from '@/lib/api/assessment-types';
import {
  fetchReportTypes,
  createReportType,
  deleteReportType,
  type ApiReportType,
} from '@/lib/api/report-types';
import {
  fetchAssessmentDetails,
  deleteAssessmentDetail,
  type ApiAssessmentDetail,
} from '@/lib/api/assessment-details';
import { useConfirm } from '@/components/ui/confirm-dialog';
import {
  CatalogHeader,
  RichClamp,
  StatChip,
  btnGhost,
  btnPrimary,
  iconBtn,
  iconBtnDanger,
} from '@/lib/catalog-ui';

export default function AssessmentTypesPage() {
  const { session } = useCurrentSession();
  const confirm = useConfirm();
  const role = session.role;

  if (!hasCapability(role, 'report:read')) return <Forbidden />;

  const [types, setTypes] = useState<ApiAssessmentType[]>([]);
  const [rows, setRows] = useState<ApiAssessmentDetail[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [reportTypes, setReportTypes] = useState<ApiReportType[]>([]);
  const [newReportType, setNewReportType] = useState('');
  const [reportTypeBusy, setReportTypeBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchReportTypes()
      .then((rts) => {
        if (!cancelled) setReportTypes(rts);
      })
      .catch(() => {
        // report types are optional on this screen
      });
    // Load independently so a failure in one request doesn't blank the other —
    // the type dropdown must still populate even if details fail to load.
    fetchAssessmentTypes()
      .then((typeData) => {
        if (!cancelled) setTypes(typeData);
      })
      .catch((err) => {
        if (!cancelled)
          setLoadError(err instanceof Error ? err.message : 'Failed to load types of assessment');
      });
    fetchAssessmentDetails()
      .then((detailData) => {
        if (!cancelled) setRows(detailData);
      })
      .catch((err) => {
        if (!cancelled)
          setLoadError(err instanceof Error ? err.message : 'Failed to load assessment details');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleAddReportType() {
    const name = newReportType.trim();
    if (!name) return;
    setReportTypeBusy(true);
    try {
      const created = await createReportType(name);
      setReportTypes((prev) => [...prev, created]);
      setNewReportType('');
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Failed to add report type');
    } finally {
      setReportTypeBusy(false);
    }
  }

  async function handleDeleteReportType(rt: ApiReportType) {
    await confirm({
      title: `Delete report type “${rt.name}”?`,
      description: 'It disappears from the "Type of Audit Report" dropdown on the report cover.',
      confirmLabel: 'Delete',
      successMessage: 'Report type deleted',
      action: async () => {
        await deleteReportType(rt.id);
        setReportTypes((prev) => prev.filter((r) => r.id !== rt.id));
      },
    });
  }

  async function handleDelete(row: ApiAssessmentDetail) {
    await confirm({
      title: `Delete assessment details for “${row.assessmentType.name}”?`,
      description: 'The saved Summary, Objective and Approach for this type are removed.',
      confirmLabel: 'Delete',
      successMessage: 'Assessment details deleted',
      action: async () => {
        setDeletingId(row.id);
        try {
          await deleteAssessmentDetail(row.id);
          setRows((prev) => prev.filter((r) => r.id !== row.id));
        } finally {
          setDeletingId(null);
        }
      },
    });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      <CatalogHeader
        eyebrow="Assessment Catalog"
        title="Assessment Details"
        description="The standard Summary, Objective and Approach for each type of assessment — reused across every report so auditors never re-type boilerplate."
        icon={ClipboardCheck}
        stats={
          <>
            <StatChip value={rows.length} label="configured" />
            <StatChip value={types.length} label="assessment types" />
            <StatChip value={reportTypes.length} label="report types" />
          </>
        }
        actions={
          <>
            <Link href="/assessment-types/tools" className={btnGhost}>
              <Wrench className="h-4 w-4" />
              Tools
            </Link>
            <Link href="/assessment-types/team" className={btnGhost}>
              <Users className="h-4 w-4" />
              Team
            </Link>
            <Link href="/assessment-types/details/new" className={btnPrimary}>
              <Plus className="h-4 w-4" />
              Add details
            </Link>
          </>
        }
      />

      {loadError && (
        <p className="rounded-lg border border-neon-red/40 bg-neon-red/10 px-3.5 py-2.5 text-xs text-neon-red">
          {loadError}
        </p>
      )}

      {/* Type of Audit Report catalog — feeds the report cover's dropdown. */}
      <section className="animate-fade-in rounded-2xl border border-border bg-card/50 p-5">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/10 text-primary">
            <FileText className="h-4 w-4" />
          </span>
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              Types of Audit Report
              <span className="rounded-full bg-secondary/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {reportTypes.length}
              </span>
            </h2>
            <p className="text-xs text-muted-foreground">
              These options populate the report cover&apos;s “Type of Audit Report” dropdown.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {reportTypes.map((rt) => (
            <span
              key={rt.id}
              className="group inline-flex items-center gap-2 rounded-full border border-border bg-background/60 py-1.5 pl-3 pr-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/30"
            >
              {rt.name}
              <button
                type="button"
                onClick={() => handleDeleteReportType(rt)}
                aria-label={`Delete ${rt.name}`}
                title="Delete"
                className="grid h-5 w-5 place-items-center rounded-full text-muted-foreground/60 transition-colors hover:bg-neon-red/10 hover:text-neon-red"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </span>
          ))}
          {reportTypes.length === 0 && (
            <span className="text-xs text-muted-foreground/60">No report types yet.</span>
          )}
        </div>

        <div className="mt-4 flex max-w-md gap-2">
          <input
            type="text"
            value={newReportType}
            onChange={(e) => setNewReportType(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleAddReportType();
              }
            }}
            placeholder="e.g. First Audit Report"
            className="flex-1 rounded-lg border border-border bg-background/60 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <button
            type="button"
            onClick={() => void handleAddReportType()}
            disabled={reportTypeBusy || !newReportType.trim()}
            className={btnPrimary}
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>
      </section>

      {rows.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid gap-4">
          {rows.map((row) => (
            <article
              key={row.id}
              className="group animate-fade-in rounded-2xl border border-border bg-card/50 p-5 transition-all hover:border-primary/30 hover:shadow-glow-sm"
            >
              <div className="flex items-start justify-between gap-3 border-b border-border/60 pb-3.5">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
                    <ClipboardCheck className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold tracking-tight text-foreground">
                      {row.assessmentType.name}
                    </h3>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                      Type of assessment
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Link
                    href={`/assessment-types/details/${row.assessmentTypeId}`}
                    aria-label={`Edit ${row.assessmentType.name}`}
                    title="Edit"
                    className={iconBtn}
                  >
                    <Pencil className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(row)}
                    disabled={deletingId === row.id}
                    aria-label={`Delete ${row.assessmentType.name}`}
                    title="Delete"
                    className={iconBtnDanger}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid gap-x-6 gap-y-5 pt-4 md:grid-cols-3">
                <DetailField icon={FileText} label="Summary" text={row.summary} />
                <DetailField icon={Target} label="Objective" text={row.objective} />
                <DetailField icon={ListChecks} label="Approach" text={row.approach} />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function DetailField({
  icon: Icon,
  label,
  text,
}: {
  icon: ComponentType<LucideProps>;
  label: string;
  text: string | null;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <Icon className="h-3.5 w-3.5 text-primary/70" />
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
      </div>
      <RichClamp text={text} />
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 py-16 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-xl bg-secondary/50 text-muted-foreground/60">
        <ClipboardCheck className="h-6 w-6" />
      </span>
      <p className="text-sm font-medium">No assessment details yet.</p>
      <p className="max-w-sm text-xs text-muted-foreground">
        Add the standard Summary, Objective and Approach for a type of assessment — it&apos;ll be
        reused on every matching report.
      </p>
      <Link href="/assessment-types/details/new" className={btnPrimary}>
        <Plus className="h-4 w-4" />
        Add assessment details
      </Link>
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
            capability. Switch role from the top bar to view assessment types.
          </p>
        </div>
      </section>
    </div>
  );
}
