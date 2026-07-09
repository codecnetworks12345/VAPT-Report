'use client';

import { useEffect, useRef, useState } from 'react';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import {
  ClassicEditor,
  Essentials,
  Autoformat,
  Paragraph,
  Heading,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  BlockQuote,
  Link,
  List,
  Alignment,
  Image,
  ImageToolbar,
  ImageCaption,
  ImageStyle,
  ImageResize,
  ImageUpload,
  ImageInsert,
  AutoImage,
  Base64UploadAdapter,
  PasteFromOffice,
  Table,
  TableToolbar,
  TextTransformation,
} from 'ckeditor5';
import 'ckeditor5/ckeditor5.css';

export interface RichTextEditorProps {
  /** Current HTML content. */
  value: string;
  /** Called with the new HTML on every edit. */
  onChange: (html: string) => void;
  /** Placeholder shown when the editor is empty. */
  placeholder?: string;
  /** Render the editor read-only. */
  disabled?: boolean;
  /** Extra class(es) on the editor wrapper. */
  className?: string;
}

/**
 * Normalize the HTML CKEditor receives, fixing two Word-paste artifacts:
 *
 *  1. **Numbering** — Word pastes each numbered heading as its own <ol> that
 *     restarts at 1 ("1. 1. 1."). Consecutive ordered lists separated only by
 *     their sub-bullet lists are folded into a single <ol> (the intervening
 *     <ul>s nest under the preceding item) so the numbering runs "1. 2. 3."
 *
 *  2. **Broken images** — copying text + an image together from Word only puts
 *     a local file reference (`file:///…`) on the clipboard, not the image
 *     bytes; the browser can't read local files, so it renders a broken
 *     placeholder. Drop images whose src the browser can't load (keep data: and
 *     http(s): images, which do render and embed into the .docx).
 *
 * Returns the original string untouched when nothing changed, so the controlled
 * `data` prop stays stable while typing (no cursor jumps).
 */
/**
 * Coerce a possibly-non-string value to HTML. Older persisted report state held
 * the Approach field as a string[] (bullet lines); tolerate that (and anything
 * else) so the editor never crashes — each array line becomes a paragraph.
 */
function coerceHtml(value: unknown): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return value
      .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      .map((line) => `<p>${esc(line)}</p>`)
      .join('');
  }
  return '';
}

function normalizeEditorHtml(html: string): string {
  if (!html || typeof window === 'undefined') return html;
  const hasLists = (html.match(/<ol[\s>]/gi)?.length ?? 0) >= 2;
  const hasImg = /<img[\s>]/i.test(html);
  if (!hasLists && !hasImg) return html;

  let doc: Document;
  try {
    doc = new DOMParser().parseFromString(html, 'text/html');
  } catch {
    return html;
  }
  const isEl = (n: Element | null, name: string): boolean =>
    !!n && n.tagName.toLowerCase() === name;
  let changed = false;

  // 1) Remove ONLY images the browser can never load — Word's local file
  //    references (`file:///…`), relative temp names, or empty src — which show
  //    as a broken placeholder. Keep data:, http(s): and blob: images: the last
  //    is CKEditor's own transient URL while a genuinely-pasted/uploaded image
  //    converts to base64, so stripping it would kill a real paste.
  if (hasImg) {
    for (const img of Array.from(doc.body.querySelectorAll('img'))) {
      const src = (img.getAttribute('src') ?? '').trim();
      if (/^(data:|https?:|blob:)/i.test(src)) continue;
      const parent = img.parentElement;
      img.remove();
      changed = true;
      if (
        parent &&
        parent !== doc.body &&
        parent.children.length === 0 &&
        !parent.textContent?.trim()
      ) {
        parent.remove();
      }
    }
  }

  // 2) Fold consecutive ordered lists so numbering continues 1, 2, 3, …
  //    Word splits one logical outline into several <ol> fragments at its
  //    sub-bullet lists AND at page-break gaps (empty paragraphs); both must be
  //    crossed so the numbering doesn't restart at 1.
  if (hasLists) {
    // A blank spacer block (empty <p>/<div>/<br>) — spacing, not real content.
    const isSpacer = (el: Element): boolean => {
      const t = el.tagName.toLowerCase();
      if (t !== 'p' && t !== 'div' && t !== 'br') return false;
      if (el.querySelector('img, table, ul, ol')) return false;
      return !(el.textContent ?? '').trim();
    };
    let node: Element | null = doc.body.firstElementChild;
    while (node) {
      if (isEl(node, 'ol')) {
        // Gather the run of following ordered/bulleted lists and blank spacers.
        const run: Element[] = [];
        let sib = node.nextElementSibling;
        while (sib && (isEl(sib, 'ol') || isEl(sib, 'ul') || isSpacer(sib))) {
          run.push(sib);
          sib = sib.nextElementSibling;
        }
        // Don't consume spacers that merely trail the whole list.
        while (run.length && !isEl(run[run.length - 1]!, 'ol') && !isEl(run[run.length - 1]!, 'ul')) {
          run.pop();
        }
        const totalOls = 1 + run.filter((e) => isEl(e, 'ol')).length;
        if (totalOls >= 2) {
          for (const el of run) {
            if (isEl(el, 'ol')) {
              while (el.firstElementChild) node.appendChild(el.firstElementChild);
              el.remove();
            } else if (isEl(el, 'ul')) {
              const lastLi = node.lastElementChild;
              if (lastLi && isEl(lastLi, 'li')) lastLi.appendChild(el);
              else el.remove();
            } else {
              el.remove(); // blank spacer between list fragments
            }
          }
          changed = true;
          node = node.nextElementSibling;
          continue;
        }
      }
      node = node.nextElementSibling;
    }
  }

  return changed ? doc.body.innerHTML : html;
}

/**
 * Full-featured rich-text editor (CKEditor 5). "Paste from Office" preserves
 * Word formatting (real bullets, headings, tables), and images paste/upload as
 * base64 — which the server HTML→OOXML converter embeds into the .docx.
 *
 * NOTE: configured with `licenseKey: 'GPL'`. For a proprietary/production build
 * review CKEditor's licensing (a commercial license may be required).
 */
export default function RichEditorImpl({
  value: rawValue,
  onChange,
  placeholder,
  disabled,
  className,
}: RichTextEditorProps) {
  // Tolerate legacy non-string values (e.g. the old Approach string[]).
  const value = coerceHtml(rawValue);
  // Distinguish our own onChange echoes from external value changes so we only
  // push new data into the editor when it genuinely changed from the outside:
  //  - our own edit → parent stores it → value comes back === lastEmitted → skip
  //    (re-pushing would reset the selection and swallow toolbar actions like
  //    "bulleted list").
  //  - external change (loading a report, or the type-select auto-fill) →
  //    value !== lastEmitted → re-seed the editor with the new content.
  const lastEmitted = useRef<string | null>(null);
  const [data, setData] = useState<string>(() => normalizeEditorHtml(value));
  useEffect(() => {
    if (value !== lastEmitted.current) {
      setData(normalizeEditorHtml(value));
    }
  }, [value]);

  return (
    <div className={className ? `rich-ck ${className}` : 'rich-ck'}>
      <CKEditor
        editor={ClassicEditor}
        data={data}
        disabled={disabled}
        config={{
          licenseKey: 'GPL',
          placeholder,
          plugins: [
            Essentials,
            Autoformat,
            Paragraph,
            Heading,
            Bold,
            Italic,
            Underline,
            Strikethrough,
            BlockQuote,
            Link,
            List,
            Alignment,
            Image,
            ImageToolbar,
            ImageCaption,
            ImageStyle,
            ImageResize,
            ImageUpload,
            ImageInsert,
            AutoImage,
            Base64UploadAdapter,
            PasteFromOffice,
            Table,
            TableToolbar,
            TextTransformation,
          ],
          toolbar: [
            'undo',
            'redo',
            '|',
            'heading',
            '|',
            'bold',
            'italic',
            'underline',
            'strikethrough',
            '|',
            'alignment',
            '|',
            'bulletedList',
            'numberedList',
            '|',
            'link',
            'insertImage',
            'insertTable',
            'blockQuote',
          ],
          image: {
            toolbar: [
              'imageStyle:inline',
              'imageStyle:block',
              'imageStyle:side',
              '|',
              'toggleImageCaption',
              'imageTextAlternative',
              '|',
              'resizeImage',
            ],
          },
          table: { contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells'] },
        }}
        onChange={(_evt, editor) => {
          const html = editor.getData();
          lastEmitted.current = html;
          onChange(html);
        }}
      />
    </div>
  );
}
