/**
 * One-time template prep — Page 7 Introduction "Summary" paragraph.
 *
 * The paragraph under the Introduction → Summary heading is boilerplate with
 * inline {clientName}/{scope} tags. Replace the whole paragraph with a single
 * {summary} tag so the saved report_methodology.summary renders; the server
 * builds the old boilerplate (values filled in) as the fallback when unset.
 * Idempotent.
 *   node template/prep-intro-summary.mjs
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

if (xml.includes('{summary}')) {
  console.log('Already prepped — {summary} tag present.');
  process.exit(0);
}

// Unique anchor inside the Summary paragraph (the sentence is split across runs).
const anchor = 'assigned the task of carrying out';
const at = xml.indexOf(anchor);
if (at === -1) throw new Error(`Summary paragraph anchor not found: "${anchor}"`);

const pStart = Math.max(xml.lastIndexOf('<w:p ', at), xml.lastIndexOf('<w:p>', at));
const pEnd = xml.indexOf('</w:p>', at) + '</w:p>'.length;
let para = xml.slice(pStart, pEnd);

// First <w:t> becomes the tag, the rest are emptied; drop yellow highlighting
// so the rendered value doesn't inherit the template's marker formatting.
let used = false;
para = para
  .replace(/<w:highlight w:val="yellow"\/>/g, '')
  .replace(/<w:t[^>]*>[^<]*<\/w:t>/g, () => {
    if (!used) {
      used = true;
      return '<w:t xml:space="preserve">{summary}</w:t>';
    }
    return '<w:t xml:space="preserve"></w:t>';
  });

xml = xml.slice(0, pStart) + para + xml.slice(pEnd);
zip.file('word/document.xml', xml);
fs.writeFileSync(templatePath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log('Introduction Summary paragraph tagged: {summary}');
