/**
 * One-time template fix — restore the Tools table's solid bottom border.
 *
 * The original table closed with a thick solid bottom (single, sz 18) carried on
 * the LAST data row's cells. Collapsing the 8 rows into a single {#tools} loop
 * row dropped that, so the rendered table ended with the table-level dotted
 * border instead. This promotes the table-level BOTTOM border to the same solid
 * sz 18, so the table bottom is always a clean solid line no matter how many
 * tool rows render (internal separators stay dotted; header keeps its solid line).
 *
 * Idempotent.
 *   node template/prep-tools-border.mjs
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

const anchor = xml.indexOf('Name of Tool');
if (anchor === -1) throw new Error('Tools table not found');
const tblStart = xml.lastIndexOf('<w:tbl>', anchor);
const tblPrEnd = xml.indexOf('</w:tblPr>', tblStart) + '</w:tblPr>'.length;
const tblPr = xml.slice(tblStart, tblPrEnd);

const SOLID = '<w:bottom w:val="single" w:sz="18" w:space="0" w:color="000000"/>';
if (tblPr.includes(SOLID)) {
  console.log('Tools table bottom border already solid — nothing to do.');
  process.exit(0);
}

const fixed = tblPr.replace(
  /<w:bottom w:val="dotted"[^>]*\/>/,
  SOLID,
);
if (fixed === tblPr) throw new Error('Could not find the table-level dotted bottom border to fix');

xml = xml.slice(0, tblStart) + fixed + xml.slice(tblPrEnd);
zip.file('word/document.xml', xml);
fs.writeFileSync(templatePath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log('Tools table bottom border restored to solid:', templatePath);
