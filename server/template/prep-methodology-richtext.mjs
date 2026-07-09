/**
 * One-time template prep — convert the three methodology fields (Framework,
 * Activity Type, Audit Approach) from plain `{tag}` substitution (which sat in
 * yellow-highlighted single-bullet rows) into raw-XML placeholders fed by the
 * rich-text editors' HTML. This lets their bullet lists / formatting render
 * exactly like the editor, with no inherited yellow highlight.
 *
 * The section headings above each field ("Methodology Followed", "Activity
 * Type", "Approach") are kept. Idempotent.
 *   node template/prep-methodology-richtext.mjs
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

// Raw-XML tag each field becomes — named `…Content` to match {@scanningContent}.
const swaps = [
  { plain: '{approach}', raw: '{@approachContent}', legacy: '{@approachXml}' },
  { plain: '{framework}', raw: '{@frameworkContent}', legacy: '{@frameworkXml}' },
  { plain: '{activityType}', raw: '{@activityTypeContent}', legacy: '{@activityTypeXml}' },
  { plain: '{auditApproach}', raw: '{@auditApproachContent}', legacy: '{@auditApproachXml}' },
];

let changed = 0;
for (const { plain, raw, legacy } of swaps) {
  if (xml.includes(raw)) {
    console.log(`${raw} already present — skip.`);
    continue;
  }
  // Rename an earlier `…Xml` placeholder to the `…Content` convention.
  if (xml.includes(legacy)) {
    xml = xml.replace(legacy, raw);
    changed++;
    console.log(`${legacy} → ${raw}`);
    continue;
  }
  // Fresh template: replace the whole enclosing <w:p>…</w:p> (yellow highlight +
  // single bullet) with a clean paragraph holding only the raw-XML tag.
  const idx = xml.indexOf(plain);
  if (idx === -1) {
    console.log(`${plain} not found — skip.`);
    continue;
  }
  const pStart = Math.max(xml.lastIndexOf('<w:p ', idx), xml.lastIndexOf('<w:p>', idx));
  const pEnd = xml.indexOf('</w:p>', idx) + '</w:p>'.length;
  const placeholder = `<w:p><w:r><w:t xml:space="preserve">${raw}</w:t></w:r></w:p>`;
  xml = xml.slice(0, pStart) + placeholder + xml.slice(pEnd);
  changed++;
  console.log(`${plain} → ${raw}`);
}

if (changed) {
  zip.file('word/document.xml', xml);
  fs.writeFileSync(templatePath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }));
  console.log(`Done — ${changed} methodology field(s) converted to raw-XML placeholders.`);
} else {
  console.log('Nothing to do.');
}
