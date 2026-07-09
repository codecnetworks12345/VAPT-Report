/**
 * Fix — move the {#phases} loop-open tag into its own paragraph.
 *
 * It was inlined with the title ("{#phases}{title}"), which made docxtemplater
 * drop the numbered-list formatting on every phase after the first. Putting the
 * open tag in its own (removed) paragraph repeats the title paragraph cleanly,
 * preserving numId=2 on every phase title.
 *
 * Idempotent.
 *   node template/prep-scanning-phases-fix.mjs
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

const at = xml.indexOf('{#phases}{title}');
if (at === -1) {
  console.log('Inlined {#phases}{title} not found — nothing to fix.');
  process.exit(0);
}
const pStart = Math.max(xml.lastIndexOf('<w:p ', at), xml.lastIndexOf('<w:p>', at));
const pEnd = xml.indexOf('</w:p>', at) + '</w:p>'.length;
const para = xml.slice(pStart, pEnd).replace('{#phases}{title}', '{title}');
const openPara = '<w:p><w:r><w:t xml:space="preserve">{#phases}</w:t></w:r></w:p>';

xml = xml.slice(0, pStart) + openPara + para + xml.slice(pEnd);
zip.file('word/document.xml', xml);
fs.writeFileSync(templatePath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log('Moved {#phases} into its own paragraph.');
