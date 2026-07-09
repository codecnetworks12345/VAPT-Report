/**
 * One-time template fix — keep "Audit Activities and Timelines" on one page.
 *
 * The heading + table were splitting across a page boundary (heading + column
 * header at the bottom of one page, data rows on the next). This:
 *   1. adds <w:pageBreakBefore/> to the heading paragraph so the section starts
 *      on a fresh page; and
 *   2. marks each row of the timeline table <w:cantSplit/> so no row splits.
 *
 * Idempotent.
 *   node template/prep-timeline-page.mjs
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
const firstTOC = xml.indexOf('Audit Activities and Timelines');
const head = xml.indexOf('Audit Activities and Timelines', firstTOC + 1);
if (head === -1) throw new Error('Audit Activities and Timelines heading not found');

// 1) Page break before the heading paragraph.
const pStart = Math.max(xml.lastIndexOf('<w:p ', head), xml.lastIndexOf('<w:p>', head));
const pEnd = xml.indexOf('</w:p>', head) + '</w:p>'.length;
let para = xml.slice(pStart, pEnd);
if (!para.includes('<w:pageBreakBefore/>')) {
  // Insert right after the heading's pStyle so it sits in a schema-valid spot.
  para = para.replace(/(<w:pStyle[^>]*\/>)/, '$1<w:pageBreakBefore/>');
  if (!para.includes('<w:pageBreakBefore/>')) {
    // No pStyle? insert at the start of pPr.
    para = para.replace('<w:pPr>', '<w:pPr><w:pageBreakBefore/>');
  }
  xml = xml.slice(0, pStart) + para + xml.slice(pEnd);
}

// 2) cantSplit on the timeline table rows (recompute positions after the splice).
const head2 = xml.indexOf('Audit Activities and Timelines', xml.indexOf('Audit Activities and Timelines') + 1);
const tblStart = xml.indexOf('<w:tbl>', head2);
const tblEnd = xml.indexOf('</w:tbl>', tblStart) + '</w:tbl>'.length;
let table = xml.slice(tblStart, tblEnd);
if (!table.includes('<w:cantSplit/>')) {
  table = table.replace(/<w:trPr>/g, '<w:trPr><w:cantSplit/>');
}
xml = xml.slice(0, tblStart) + table + xml.slice(tblEnd);

zip.file('word/document.xml', xml);
fs.writeFileSync(templatePath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log('Timeline section: page break before heading + rows set to cant-split.');
