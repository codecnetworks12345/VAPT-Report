'use client';

import type { Stage1Methodology } from '@cyberops/types';
import type { SaveState } from '@/lib/reports/use-report-persistence';
import { CardSummary, RichField, TextArea } from '@/components/report/report-fields';

export function MethodologyCard({
  methodology,
  onUpdate,
  onSave,
  saveState,
}: {
  methodology: Stage1Methodology;
  onUpdate: (patch: Partial<Stage1Methodology>) => void;
  onSave?: () => void;
  saveState?: SaveState;
}) {
  return (
    <details className="rounded-lg border border-border bg-card/60 p-6 backdrop-blur" open>
      <CardSummary title="Objective, Approach & Methodology" onSave={onSave} saveState={saveState} />
      <div className="mt-4 space-y-4">
        <TextArea
          label="Summary — fills with the cover's client & scope when an assessment type is selected; blank = standard intro paragraph"
          value={methodology.summary}
          onChange={(v) => onUpdate({ summary: v })}
          rows={3}
        />
        <TextArea label="Objective" value={methodology.objective} onChange={(v) => onUpdate({ objective: v })} rows={3} />
        <RichField
          label="Approach"
          value={methodology.approach}
          onChange={(v) => onUpdate({ approach: v })}
          placeholder="Approach bullets — how the assessment is carried out…"
          compact
        />
        <RichField
          label="Audit Methodology / Framework"
          value={methodology.framework}
          onChange={(v) => onUpdate({ framework: v })}
          placeholder="e.g. OWASP MASVS, NIST 800-115, PTES…"
          compact
        />
        <RichField
          label="Activity Type"
          value={methodology.activity_type}
          onChange={(v) => onUpdate({ activity_type: v })}
          placeholder="e.g. Non-Destructive Penetration Testing"
          compact
        />
        <RichField
          label="Audit Approach (Box Testing model)"
          value={methodology.audit_approach}
          onChange={(v) => onUpdate({ audit_approach: v })}
          placeholder="e.g. Announced Grey Box Testing"
          compact
        />
        <RichField
          label="Scanning Methodology (page 11) — text, bullets & images"
          value={methodology.scanning_html}
          onChange={(html) => onUpdate({ scanning_html: html })}
        />
      </div>
    </details>
  );
}
