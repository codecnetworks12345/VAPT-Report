/**
 * One-time template prep — make the "Details of the Auditing team" table dynamic.
 *
 * Collapses the header + 6 hardcoded member rows into a single docxtemplater
 * row-loop:
 *   {#teamMembers} (cell 1) {sno} {name} {designation} {email} {quals}
 *   {certInListed}{/teamMembers} (last cell)
 * so the renderer emits one row per saved team member. The S.No column is plain
 * text in this table, so the renderer supplies a zero-padded {sno}.
 *
 * Also promotes the table-level BOTTOM border to the solid sz-18 line that the
 * original last row carried, so the table still closes cleanly with any number
 * of rows (internal separators stay dotted).
 *
 * Idempotent.
 *   node template/prep-team-loop.mjs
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
if (head === -1) throw new Error('Auditing team heading not found');
const tblStart = xml.indexOf('<w:tbl>', head);
const tblEnd = xml.indexOf('</w:tbl>', tblStart) + '</w:tbl>'.length;
let table = xml.slice(tblStart, tblEnd);

if (table.includes('{#teamMembers}')) {
  console.log('Auditing team table already looped — nothing to do.');
  process.exit(0);
}

const rows = [...table.matchAll(/<w:tr\b[\s\S]*?<\/w:tr>/g)];
if (rows.length < 3) throw new Error(`Expected header + data rows, found ${rows.length}`);

// Set a cell's text: first <w:t> gets the value, any extra runs are emptied.
function setCellText(tc, value) {
  let used = false;
  return tc.replace(/<w:t[^>]*>[^<]*<\/w:t>/g, () => {
    if (!used) {
      used = true;
      return `<w:t xml:space="preserve">${value}</w:t>`;
    }
    return '<w:t xml:space="preserve"></w:t>';
  });
}

const firstRow = rows[1][0];
const cells = [...firstRow.matchAll(/<w:tc>[\s\S]*?<\/w:tc>/g)].map((m) => m[0]);
const tags = [
  '{#teamMembers}{sno}',
  '{name}',
  '{designation}',
  '{email}',
  '{quals}',
  '{certInListed}{/teamMembers}',
];

let loopRow = firstRow;
cells.forEach((tc, i) => {
  loopRow = loopRow.replace(tc, setCellText(tc, tags[i] ?? ''));
});
loopRow = loopRow.replace(/<w:highlight w:val="yellow"\/>/g, '');

// Replace the 6 data rows with the single loop row.
const dataStart = rows[1].index;
const dataEnd = rows[rows.length - 1].index + rows[rows.length - 1][0].length;
table = table.slice(0, dataStart) + loopRow + table.slice(dataEnd);

// Promote the table-level dotted bottom border to the solid closing line.
table = table.replace(
  /<w:bottom w:val="dotted"[^>]*\/>/,
  '<w:bottom w:val="single" w:sz="18" w:space="0" w:color="auto"/>',
);

xml = xml.slice(0, tblStart) + table + xml.slice(tblEnd);
zip.file('word/document.xml', xml);
fs.writeFileSync(templatePath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log('Auditing team table converted to a {#teamMembers} row-loop + bottom border fixed.');
