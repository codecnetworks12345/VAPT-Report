/**
 * One-time template prep.
 *
 * Converts the cover-page placeholders of the converted Word template
 * (`stage1-template.docx`) into docxtemplater tags so the report data can be
 * injected at request time. Only the FIRST table (the cover page) is touched —
 * the rest of the 22-page document is left untouched and can be tagged later
 * as more report sections are wired up.
 *
 * Re-run this whenever the source `.doc` is re-converted to `stage1-template.docx`:
 *   node template/prep-cover-template.mjs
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

// Bound the work to the cover table only: from the first "[Client Name]"
// placeholder to the table close that follows the Period row.
const start = xml.indexOf('[Client Name]');
if (start === -1) throw new Error('Cover table placeholders not found (already prepped?)');
const end = xml.indexOf('</w:tbl>', start);
if (end === -1) throw new Error('Could not find end of cover table');

let region = xml.slice(start, end);

// The three [DD.MM.YYYY] tokens in document order are: report release date,
// period start, period end.
const dateTags = ['{reportReleaseDate}', '{periodStart}', '{periodEnd}'];
let dateIdx = 0;
region = region
  .replace('[Client Name]', '{clientName}')
  .replace('[Client Address]', '{clientAddress}')
  .replace('[Scope]', '{scope}')
  .replace('[Type of Assessment]', '{typeOfAssessment}')
  .replace('First Audit Report', '{reportTypeCover}')
  .replace(/\[DD\.MM\.YYYY\]/g, () => dateTags[dateIdx++] ?? '')
  // Drop the "to-be-filled" yellow highlight from the value cells.
  .replace(/<w:highlight w:val="yellow"\/>/g, '');

xml = xml.slice(0, start) + region + xml.slice(end);

// ── Page 2: "Limitations on disclosure & use" ──
// Three [CLIENT NAME] placeholders in the limitations paragraphs. Only the
// client name is filled here; the [Scope] token (earlier in the paragraph) is
// left untouched. Bounded "special precautions" → the page-3 Document Control.
const p2Start = xml.indexOf('special precautions');
if (p2Start === -1) throw new Error('Limitations section not found');
const p2End = xml.indexOf('Document Control', p2Start);
if (p2End === -1) throw new Error('Could not find end of Limitations section');

let p2 = xml.slice(p2Start, p2End);
p2 = p2
  .replace(/\[CLIENT NAME\]/g, '{clientName}')
  .replace(/<w:highlight w:val="yellow"\/>/g, '');

xml = xml.slice(0, p2Start) + p2 + xml.slice(p2End);

// ── Page 3: Document Control table ──
// Bracketed placeholders, one per run, bounded to the Document Control table
// (heading → the "Report Analysis" block that follows it).
const dcStart = xml.indexOf('Document Control');
if (dcStart === -1) throw new Error('Document Control table not found');
const dcEnd = xml.indexOf('Report Analysis', dcStart);
if (dcEnd === -1) throw new Error('Could not find end of Document Control table');

let dc = xml.slice(dcStart, dcEnd);
dc = dc
  .replace(/\[CLIENT NAME\]/g, '{clientName}') // appears in the control + distribution rows
  .replace(/\[Client Address\]/g, '{clientAddress}')
  .replace(/\[Scope\]/g, '{scope}')
  .replace(/\[DOCUMENT ID\]/g, '{documentId}')
  .replace(/\[Client Tech SPOC Name\]/g, '{spocName}')
  .replace(/\[Designation\]/g, '{spocDesignation}')
  .replace(/\[Email Id\]/g, '{spocEmail}')
  .replace(/\[DD\.MM\.YYYY\]/g, '{releaseDate}') // Release date + Change-history Date of Issue
  .replace('First Audit Report', '{reportTypeCover}') // change-history remark
  .replace(/<w:highlight w:val="yellow"\/>/g, '');

xml = xml.slice(0, dcStart) + dc + xml.slice(dcEnd);

zip.file('word/document.xml', xml);
fs.writeFileSync(templatePath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }));

console.log('Cover template prepped:', templatePath);
console.log('Tags injected:', [
  'clientName',
  'clientAddress',
  'reportReleaseDate',
  'scope',
  'typeOfAssessment',
  'reportTypeCover',
  'periodStart',
  'periodEnd',
  // page 3 — Document Control
  'documentId',
  'releaseDate',
  'spocName',
  'spocDesignation',
  'spocEmail',
].join(', '));
