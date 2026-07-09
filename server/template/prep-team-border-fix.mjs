/**
 * One-time template fix — Auditing team table internal separators.
 *
 * The {#teamMembers} loop row was built from the original first data row, which
 * carried a solid (sz-18) TOP border. When the row repeats, every rendered row
 * gets that solid top → all internal separators come out solid instead of dotted.
 *
 * The header row already has its own solid bottom (the line under the header) and
 * the table-level bottom is solid (the closing line), so removing the loop row's
 * per-cell top border leaves: header = solid, internal = dotted (insideH),
 * bottom = solid — matching the original design.
 *
 * Idempotent.
 *   node template/prep-team-border-fix.mjs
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

const first = xml.indexOf('Details of the Auditing');
const head = xml.indexOf('Details of the Auditing', first + 1);
const tblStart = xml.indexOf('<w:tbl>', head);
const tblEnd = xml.indexOf('</w:tbl>', tblStart) + '</w:tbl>'.length;
let table = xml.slice(tblStart, tblEnd);

const loopIdx = table.indexOf('{#teamMembers}');
if (loopIdx === -1) throw new Error('{#teamMembers} loop row not found');
const rowStart = table.lastIndexOf('<w:tr', loopIdx);
const rowEnd = table.indexOf('</w:tr>', loopIdx) + '</w:tr>'.length;
let loopRow = table.slice(rowStart, rowEnd);

const before = loopRow;
loopRow = loopRow
  .replace(/<w:top w:val="single" w:sz="18" w:space="0" w:color="auto"\/>/g, '')
  // drop any now-empty <w:tcBorders></w:tcBorders> wrappers.
  .replace(/<w:tcBorders>\s*<\/w:tcBorders>/g, '');

if (loopRow === before) {
  console.log('Loop row already has no solid top border — nothing to do.');
  process.exit(0);
}

table = table.slice(0, rowStart) + loopRow + table.slice(rowEnd);
xml = xml.slice(0, tblStart) + table + xml.slice(tblEnd);
zip.file('word/document.xml', xml);
fs.writeFileSync(templatePath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log('Auditing team loop-row solid top border removed — internal separators now dotted.');
