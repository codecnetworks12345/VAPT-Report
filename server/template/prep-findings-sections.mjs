/**
 * One-time template prep — make the "Executive Summary" table (page 15) and the
 * "Detailed Observations" section data-driven from the saved report findings.
 *
 *  1. Executive Summary: collapse the sample + empty rows into one docxtemplater
 *     row-loop `{#findings} … {/findings}`. The S. No column is a Word numbered
 *     list (numId 47) so each looped row auto-numbers 1, 2, 3, …
 *  2. Detailed Observations: replace the two hardcoded sample finding blocks
 *     (everything between the "Detailed Observations" heading and the
 *     "Appendices" heading) with a single raw-XML tag `{@detailedObservations}`
 *     that the renderer fills with per-finding tables + evidence images.
 *
 * Idempotent: re-running after a successful prep is a no-op.
 *   node template/prep-findings-sections.mjs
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

if (xml.includes('{#findings}') && xml.includes('{@detailedObservations}')) {
  console.log('Findings sections already prepped — nothing to do.');
  process.exit(0);
}

/* ───────── 2. Detailed Observations first (keeps Exec-Summary offsets valid) ───────── */

if (!xml.includes('{@detailedObservations}')) {
  // The section heading (not the TOC entry) lives well past the front matter.
  const doHeading = xml.indexOf('Detailed Observations', 250000);
  if (doHeading === -1) throw new Error('Detailed Observations section heading not found');
  const contentStart = xml.indexOf('</w:p>', doHeading) + '</w:p>'.length;

  const appIdx = xml.indexOf('Appendices', doHeading);
  if (appIdx === -1) throw new Error('Appendices heading (end of Detailed Observations) not found');
  // Start of the Appendices heading paragraph — last <w:p …> / <w:p> before it.
  const before = xml.slice(0, appIdx);
  const pMatches = [...before.matchAll(/<w:p[ >]/g)];
  const appPStart = pMatches[pMatches.length - 1].index;

  if (appPStart <= contentStart) throw new Error('Bad Detailed Observations bounds');

  const rawPara =
    '<w:p><w:r><w:t xml:space="preserve">{@detailedObservations}</w:t></w:r></w:p>';
  xml = xml.slice(0, contentStart) + rawPara + xml.slice(appPStart);
  console.log('Detailed Observations block replaced with {@detailedObservations}.');
}

/* ───────── 1. Executive Summary row-loop ───────── */

if (!xml.includes('{#findings}')) {
  const anchor = xml.indexOf('Observation/ Vulnerability title');
  if (anchor === -1) throw new Error('Executive Summary table not found');
  const tblStart = xml.lastIndexOf('<w:tbl>', anchor);
  const tblEnd = xml.indexOf('</w:tbl>', anchor) + '</w:tbl>'.length;
  const table = xml.slice(tblStart, tblEnd);

  const rows = [...table.matchAll(/<w:tr\b[\s\S]*?<\/w:tr>/g)];
  if (rows.length < 4) throw new Error(`Expected header + data + empty rows, found ${rows.length}`);

  // Use a clean empty row (row 3) as the loop template — it already has the
  // correct 9-cell layout, dotted borders and the numId-47 S. No list.
  const baseRow = rows[3][0];
  const cells = [...baseRow.matchAll(/<w:tc>[\s\S]*?<\/w:tc>/g)].map((m) => m[0]);
  if (cells.length !== 9) throw new Error(`Expected 9 cells in the loop row, found ${cells.length}`);

  const RPR =
    '<w:rPr><w:rFonts w:ascii="Century Gothic" w:hAnsi="Century Gothic"/>' +
    '<w:sz w:val="14"/><w:szCs w:val="14"/></w:rPr>';
  const tags = [
    '{#findings}',
    '{affectedAsset}',
    '{title}',
    '{cveCwe}',
    '{cvss}',
    '{severity}',
    '{recommendation}',
    '{reference}',
    '{newOrRepeat}{/findings}',
  ];

  let loopRow = baseRow;
  cells.forEach((cell, i) => {
    const run = `<w:r>${RPR}<w:t xml:space="preserve">${tags[i]}</w:t></w:r>`;
    const injected = cell.replace('</w:p>', `${run}</w:p>`);
    loopRow = loopRow.replace(cell, injected);
  });

  // Replace all data + empty rows (rows[1..last]) with the single loop row.
  const first = rows[1];
  const last = rows[rows.length - 1];
  const dataStart = first.index;
  const dataEnd = last.index + last[0].length;
  const newTable = table.slice(0, dataStart) + loopRow + table.slice(dataEnd);
  xml = xml.slice(0, tblStart) + newTable + xml.slice(tblEnd);
  console.log('Executive Summary table converted to a {#findings} row-loop.');
}

zip.file('word/document.xml', xml);
fs.writeFileSync(templatePath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log('Findings sections prepped:', templatePath);
