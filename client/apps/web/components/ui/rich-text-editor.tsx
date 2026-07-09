'use client';

import dynamic from 'next/dynamic';

export type { RichTextEditorProps } from './rich-editor-impl';

/**
 * Reusable rich-text editor (CKEditor 5). Import this anywhere a formatted-text
 * field is needed:
 *
 * ```tsx
 * import { RichTextEditor } from '@/components/ui/rich-text-editor';
 * <RichTextEditor value={html} onChange={setHtml} placeholder="…" />
 * ```
 *
 * Props: `value`, `onChange(html)`, `placeholder?`, `disabled?`, `className?`.
 * The value is HTML, so it plugs straight into form state / validation like any
 * controlled input. Loaded client-only (CKEditor touches `window`).
 */
export const RichTextEditor = dynamic(() => import('./rich-editor-impl'), {
  ssr: false,
  loading: () => (
    <div className="min-h-[120px] rounded-md border border-border bg-background/60 px-3 py-2 text-sm text-muted-foreground">
      Loading editor…
    </div>
  ),
});
