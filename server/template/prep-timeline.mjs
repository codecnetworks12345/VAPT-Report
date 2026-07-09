/**
 * One-time template prep — Page 10 "Audit Activities and Timelines" table.
 *
 * Tags the table so the saved report's audit-timeline fields render:
 *   Start Date  → {stage1Start}  | {stage2Start}
 *   Finish Date → {stage1Finish} | {stage2Finish}
 *   Assessment  → {stage1Days}   | {stage2Days}
 *
 * The 4 [DD.MM.YYYY] tokens are contiguous; the "No.of days" cells are split
 * across runs, so those are handled per-cell in the Assessment Time row.
 *
 * Idempotent.
 *   node template/prep-timeline.mjs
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

// Real heading (2nd occurrence — 1st is the Table of Contents entry).
const first = xml.indexOf('Audit Activities and Timelines');
const head = xml.indexOf('Audit Activities and Timelines', first + 1);
if (head === -1) throw new Error('Audit Activities and Timelines heading not found');
const tblStart = xml.indexOf('<w:tbl>', head);
const tblEnd = xml.indexOf('</w:tbl>', tblStart) + '</w:tbl>'.length;
let table = xml.slice(tblStart, tblEnd);

if (table.includes('{stage1Start}')) {
  console.log('Timeline table already prepped — nothing to do.');
  process.exit(0);
}

// 1) Dates — 4 contiguous [DD.MM.YYYY] in row order.
const dateTags = ['{stage1Start}', '{stage2Start}', '{stage1Finish}', '{stage2Finish}'];
let di = 0;
table = table.replace(/\[DD\.MM\.YYYY\]/g, () => dateTags[di++] ?? '');

// 2) "Assessment Time" row — replace the split "No.of"+" days" runs per cell.
const rows = [...table.matchAll(/<w:tr\b[\s\S]*?<\/w:tr>/g)];
const r3 = rows.find((m) => m[0].includes('Assessment Time'));
if (!r3) throw new Error('Assessment Time row not found');
const cells = [...r3[0].matchAll(/<w:tc>[\s\S]*?<\/w:tc>/g)];

function dayCell(tc, tag) {
  return tc
    .replace('<w:t>No.of</w:t>', `<w:t>${tag}</w:t>`)
    .replace(/<w:t xml:space="preserve"> days<\/w:t>/, '<w:t xml:space="preserve"></w:t>');
}
let newRow3 = r3[0]
  .replace(cells[1][0], dayCell(cells[1][0], '{stage1Days}'))
  .replace(cells[2][0], dayCell(cells[2][0], '{stage2Days}'));

table = table.replace(r3[0], newRow3);

// Drop the "to-be-filled" yellow highlight across the whole timeline table.
table = table.replace(/<w:highlight w:val="yellow"\/>/g, '');

xml = xml.slice(0, tblStart) + table + xml.slice(tblEnd);
zip.file('word/document.xml', xml);
fs.writeFileSync(templatePath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log('Timeline table prepped:', templatePath);
console.log('Tags: stage1Start/Finish/Days, stage2Start/Finish/Days');
