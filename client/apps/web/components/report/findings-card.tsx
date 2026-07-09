'use client';

import { useRef } from 'react';
import { FileImage, Plus, Trash2, Upload } from 'lucide-react';
import type { Stage1ReportFinding } from '@cyberops/types';
import { SectionSaveButton } from '@/components/report/section-save-button';
import { useConfirm } from '@/components/ui/confirm-dialog';
import type { SaveState } from '@/lib/reports/use-report-persistence';
import {
  Field,
  NEW_OR_REPEAT,
  SelectField,
  SEVERITIES,
  severityToneClass,
  TextArea,
} from '@/components/report/report-fields';
import { cn } from '@/lib/utils';

export function emptyFinding(): Stage1ReportFinding {
  return {
    title: '', affected_asset: '', cve_cwe: '', cvss: '',
    severity: 'Medium', recommendation: '', detailed_recommendation: '', reference: '',
    new_or_repeat: 'New', description: '', impact: '',
    poc_text: '', actionable_one_liner: '', evidence_images: [],
  };
}

export function FindingsCard({
  findings,
  onUpdate,
  onAdd,
  onDelete,
  onAddImage,
  onDeleteImage,
  onSave,
  saveState,
}: {
  findings: Stage1ReportFinding[];
  onUpdate: (idx: number, patch: Partial<Stage1ReportFinding>) => void;
  onAdd: () => void;
  onDelete: (idx: number) => void;
  onAddImage: (findingIdx: number, dataUrl: string) => void;
  onDeleteImage: (findingIdx: number, imgIdx: number) => void;
  onSave?: () => void;
  saveState?: SaveState;
}) {
  return (
    <section className="rounded-lg border border-border bg-card/60 p-6 backdrop-blur">
      <header className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Findings · {findings.length}</h2>
          <p className="text-xs text-muted-foreground">
            Each finding renders into both the Executive Summary table and the Detailed Observations block, plus its
            evidence images render directly after the steps-to-reproduce paragraph.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-primary hover:bg-primary/15"
          >
            <Plus className="h-3 w-3" /> Add finding
          </button>
          {onSave && saveState && <SectionSaveButton state={saveState} onClick={onSave} />}
        </div>
      </header>
      {findings.length === 0 ? (
        <p className="rounded-md border border-dashed border-border bg-background/30 px-4 py-8 text-center text-xs text-muted-foreground">
          No findings on this assessment. Add one or come back when vulns are recorded.
        </p>
      ) : (
        <div className="space-y-4">
          {findings.map((f, idx) => (
            <FindingCard
              key={idx}
              idx={idx}
              finding={f}
              onChange={(patch) => onUpdate(idx, patch)}
              onDelete={() => onDelete(idx)}
              onAddImage={(dataUrl) => onAddImage(idx, dataUrl)}
              onDeleteImage={(imgIdx) => onDeleteImage(idx, imgIdx)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function FindingCard({
  idx,
  finding,
  onChange,
  onDelete,
  onAddImage,
  onDeleteImage,
}: {
  idx: number;
  finding: Stage1ReportFinding;
  onChange: (patch: Partial<Stage1ReportFinding>) => void;
  onDelete: () => void;
  onAddImage: (dataUrl: string) => void;
  onDeleteImage: (imgIdx: number) => void;
}) {
  const confirm = useConfirm();
  const fileInputRef = useRef<HTMLInputElement>(null);

  function onFilePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach((f) => {
      if (!f.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result;
        if (typeof result === 'string') onAddImage(result);
      };
      reader.readAsDataURL(f);
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  return (
    <details className="group rounded-md border border-border/70 bg-background/40 px-4 py-3" open={idx === 0}>
      <summary className="flex cursor-pointer items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] tabular-nums text-muted-foreground">{idx + 1}.</span>
          <span className="text-sm font-medium text-foreground/90">{finding.title || 'Untitled'}</span>
          <span className={cn('rounded border px-1.5 py-px font-mono text-[10px] uppercase tracking-wider', severityToneClass(finding.severity))}>
            {finding.severity}
          </span>
          {finding.cvss && finding.cvss !== '—' && (
            <span className="font-mono text-[10px] tabular-nums text-muted-foreground">CVSS {finding.cvss}</span>
          )}
          {finding.evidence_images.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded border border-neon-cyan/40 bg-neon-cyan/10 px-1.5 py-px font-mono text-[10px] uppercase tracking-wider text-neon-cyan">
              <FileImage className="h-2.5 w-2.5" /> {finding.evidence_images.length}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={async (e) => {
            e.preventDefault();
            await confirm({
              title: `Delete finding “${finding.title || 'Untitled'}”?`,
              description: 'It is removed from the Executive Summary and Detailed Observations.',
              confirmLabel: 'Delete',
              successMessage: 'Finding deleted',
              action: () => onDelete(),
            });
          }}
          className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground/40 hover:bg-severity-critical/10 hover:text-severity-critical"
          title="Delete finding"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </summary>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <Field label="Title" value={finding.title} onChange={(v) => onChange({ title: v })} />
        <Field label="Affected Asset i.e. IP/URL/Application etc." value={finding.affected_asset} onChange={(v) => onChange({ affected_asset: v })} />
        <Field label="CVE / CWE" value={finding.cve_cwe} onChange={(v) => onChange({ cve_cwe: v })} />
        <Field label="CVSS" value={finding.cvss} onChange={(v) => onChange({ cvss: v })} />
        <SelectField label="Severity" value={finding.severity} options={SEVERITIES} onChange={(v) => onChange({ severity: v })} />
        <SelectField label="New or Repeat" value={finding.new_or_repeat} options={NEW_OR_REPEAT} onChange={(v) => onChange({ new_or_repeat: v })} />
        <Field label="Reference URL" value={finding.reference} onChange={(v) => onChange({ reference: v })} />
        <Field label="Actionable one-liner (summary)" value={finding.actionable_one_liner} onChange={(v) => onChange({ actionable_one_liner: v })} />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3">
        <TextArea label="Detailed observation" value={finding.description} onChange={(v) => onChange({ description: v })} rows={3} />
        <TextArea label="Impact" value={finding.impact} onChange={(v) => onChange({ impact: v })} rows={3} />
        <TextArea label="Recommendation (Executive Summary — short)" value={finding.recommendation} onChange={(v) => onChange({ recommendation: v })} rows={3} />
        <TextArea label="Detailed recommendation (Detailed Observations)" value={finding.detailed_recommendation} onChange={(v) => onChange({ detailed_recommendation: v })} rows={3} />
        <TextArea label="References to Evidences / Proof of Concept" value={finding.poc_text} onChange={(v) => onChange({ poc_text: v })} rows={4} />

        {/* Evidence images */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              Evidence images · {finding.evidence_images.length}
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-primary hover:bg-primary/15"
            >
              <Upload className="h-3 w-3" /> Upload image
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={onFilePicked}
              className="hidden"
            />
          </div>
          {finding.evidence_images.length === 0 ? (
            <p className="rounded-md border border-dashed border-border bg-background/30 px-3 py-4 text-center text-[11px] text-muted-foreground">
              No screenshots / evidence attached yet. They render inline after Steps to reproduce in the .docx + .pdf output.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {finding.evidence_images.map((src, imgIdx) => (
                <div key={imgIdx} className="group/img relative overflow-hidden rounded-md border border-border bg-background/30">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={`Evidence ${imgIdx + 1}`} className="block h-32 w-full object-contain" />
                  <button
                    type="button"
                    onClick={async () => {
                      await confirm({
                        title: `Delete evidence image ${imgIdx + 1}?`,
                        confirmLabel: 'Delete',
                        successMessage: 'Evidence image deleted',
                        action: () => onDeleteImage(imgIdx),
                      });
                    }}
                    className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded bg-background/80 text-severity-critical opacity-0 transition-opacity group-hover/img:opacity-100"
                    title="Delete image"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </details>
  );
}
