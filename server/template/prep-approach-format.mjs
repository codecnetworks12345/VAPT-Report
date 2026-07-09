/**
 * One-time template prep — fix Objective/Approach (page 7) formatting.
 *
 * Both the {objective} and {approach} paragraphs were authored with justified
 * alignment (<w:jc w:val="both"/>), which stretches every line to the full page
 * width and blows out the inter-word spacing once multi-line content is injected.
 * This left-aligns those two paragraphs and removes the leftover yellow
 * "to-be-filled" highlight from them.
 *
 * Idempotent: re-running after a successful prep is a no-op.
 *   node template/prep-approach-format.mjs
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

let changed = false;
for (const tag of ['{objective}', '{approach}']) {
  const at = xml.indexOf(tag);
  if (at === -1) {
    console.log(`tag ${tag} not found — skipping`);
    continue;
  }
  const pStart = Math.max(xml.lastIndexOf('<w:p>', at), xml.lastIndexOf('<w:p ', at));
  const pEnd = xml.indexOf('</w:p>', at);
  if (pStart === -1 || pEnd === -1) {
    console.log(`paragraph for ${tag} not found — skipping`);
    continue;
  }
  const para = xml.slice(pStart, pEnd);
  const fixed = para
    .replace(/<w:jc w:val="both"\/>/g, '<w:jc w:val="left"/>')
    .replace(/<w:highlight w:val="yellow"\/>/g, '');
  if (fixed !== para) {
    xml = xml.slice(0, pStart) + fixed + xml.slice(pEnd);
    changed = true;
    console.log(`${tag}: justified → left + highlight cleared`);
  } else {
    console.log(`${tag}: already left-aligned / clean`);
  }
}

if (changed) {
  zip.file('word/document.xml', xml);
  fs.writeFileSync(templatePath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }));
  console.log('Objective/Approach formatting fixed:', templatePath);
} else {
  console.log('Nothing to change — already prepped.');
}
