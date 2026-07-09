/**
 * One-time template prep — make the "Tools / Software Used" table (page 12)
 * data-driven.
 *
 * The table ships with a header row + 8 hardcoded tool rows. This collapses the
 * 8 rows into a single docxtemplater row-loop:
 *   {#tools} (cell 1) … {name} {version} {source}{/tools} (last cell)
 * so the renderer can emit one row per saved report tool. The S.No column is a
 * Word numbered list (numId 9), so each looped row auto-numbers 1, 2, 3, …
 *
 * Idempotent: re-running after a successful prep is a no-op.
 *   node template/prep-tools-loop.mjs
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
if (anchor === -1) throw new Error('Tools table not found (Name of Tool)');
const tblStart = xml.lastIndexOf('<w:tbl>', anchor);
const tblEnd = xml.indexOf('</w:tbl>', anchor) + '</w:tbl>'.length;
const table = xml.slice(tblStart, tblEnd);

if (table.includes('{#tools}')) {
  console.log('Tools table already looped — nothing to do.');
  process.exit(0);
}

const rows = [...table.matchAll(/<w:tr\b[\s\S]*?<\/w:tr>/g)];
if (rows.length < 3) throw new Error(`Expected header + data rows, found ${rows.length}`);

// rows[0] = header, rows[1..] = the 8 hardcoded data rows.
const first = rows[1];
const last = rows[rows.length - 1];
const dataStart = first.index;
const dataEnd = last.index + last[0].length;

// Build the loop row from the first data row (Nessus / 10.7.2 / Licensed).
let loopRow = first[0]
  .replace('<w:t>Nessus Professional</w:t>', '<w:t>{name}</w:t>')
  .replace('<w:t>10.7.2</w:t>', '<w:t>{version}</w:t>')
  .replace('<w:t>Licensed</w:t>', '<w:t>{source}{/tools}</w:t>')
  .replace(/<w:highlight w:val="yellow"\/>/g, '');

// Inject the loop-open tag into the (empty, list-numbered) first cell — add a
// run right before that cell's paragraph close.
const firstClose = loopRow.indexOf('</w:p>');
const openRun =
  '<w:r><w:rPr><w:rFonts w:ascii="Century Gothic" w:hAnsi="Century Gothic"/>' +
  '<w:sz w:val="16"/><w:szCs w:val="18"/></w:rPr>' +
  '<w:t xml:space="preserve">{#tools}</w:t></w:r>';
loopRow = loopRow.slice(0, firstClose) + openRun + loopRow.slice(firstClose);

const newTable = table.slice(0, dataStart) + loopRow + table.slice(dataEnd);
xml = xml.slice(0, tblStart) + newTable + xml.slice(tblEnd);

zip.file('word/document.xml', xml);
fs.writeFileSync(templatePath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log('Tools table converted to a {#tools} row-loop:', templatePath);
