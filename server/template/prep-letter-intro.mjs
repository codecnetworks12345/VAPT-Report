/**
 * One-time template prep — Page 6 (Letter for Reference) + Page 7 (Introduction).
 *
 * The letter/intro boilerplate already lives in `stage1-template.docx` and most
 * of its tags ({clientName}, {clientAddress}, {scope}, {objective}, {approach})
 * are already present. This converts the remaining bracketed placeholders on the
 * letter page into docxtemplater tags:
 *   - the letter date  [DD.MM.YYYY]      → {letterDate}
 *   - "i.e. [Scope]"   [Scope]           → {scope}
 *   - audit window     [DD.MM.YYYY] x2   → {periodStart}, {periodEnd}
 *
 * Idempotent: re-running after a successful prep is a no-op.
 *   node template/prep-letter-intro.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PizZip from 'pizzip';

const here = path.dirname(fileURLToPath(import.meta.url));
const templatePath = path.join(here, 'stage1-template.docx');

const zip = new PizZip(fs.readFileSync(templatePath));
const xmlFile = zip.file('word/document.xml');
if (!xmlFile) throw new Error('word/document.xml not found in template');
let xml = xmlFile.asText();

// Bound to the real "Letter for Reference" heading (2nd occurrence — the 1st is
// the Table of Contents entry) through "Restrictions and Assumptions" (which
// closes the introduction page). This captures the letter + intro only.
const tocHit = xml.indexOf('Letter for Reference');
const start = xml.indexOf('Letter for Reference', tocHit + 1);
const end = xml.indexOf('Restrictions and Assumptions');
if (start === -1 || end === -1) throw new Error('Letter / Introduction region not found');

const before = xml.slice(start, end);

// Three [DD.MM.YYYY] tokens in document order: letter date, audit start, audit end.
const dateTags = ['{letterDate}', '{periodStart}', '{periodEnd}'];
let di = 0;
const region = before
  .replace(/\[Scope\]/g, '{scope}')
  .replace(/\[DD\.MM\.YYYY\]/g, () => dateTags[di++] ?? '')
  .replace(/<w:highlight w:val="yellow"\/>/g, '');

if (region === before) {
  console.log('Letter / Introduction already prepped — nothing to do.');
} else {
  xml = xml.slice(0, start) + region + xml.slice(end);
  zip.file('word/document.xml', xml);
  fs.writeFileSync(templatePath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }));
  console.log('Letter / Introduction prepped:', templatePath);
  console.log('Tags injected: scope, letterDate, periodStart, periodEnd');
}
