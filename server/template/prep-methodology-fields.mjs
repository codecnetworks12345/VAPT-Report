/**
 * One-time template prep — Page 11 "Methodology Followed" value fields.
 *
 * Tags the four value paragraphs so the saved report_methodology values render:
 *   Methodology Followed   → {framework}
 *   Activity Type          → {activityType}
 *   Approach               → {auditApproach}
 *   Scanning Methodology   → {scanningIntro}  (the intro paragraph only)
 *
 * The big scanning-phases boilerplate below the intro is left untouched.
 * Scoped to the methodology section so the anchors are unambiguous. Idempotent.
 *   node template/prep-methodology-fields.mjs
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

// Set a paragraph's text: first <w:t> gets the value, extra runs are emptied.
function setParagraphText(para, value) {
  let used = false;
  return para.replace(/<w:t[^>]*>[^<]*<\/w:t>/g, () => {
    if (!used) {
      used = true;
      return `<w:t xml:space="preserve">${value}</w:t>`;
    }
    return '<w:t xml:space="preserve"></w:t>';
  });
}

function tagParagraph(region, anchor, tag) {
  if (region.includes(tag)) return region; // already tagged
  const at = region.indexOf(anchor);
  if (at === -1) {
    console.log(`  anchor not found (already prepped?): "${anchor}"`);
    return region;
  }
  const pStart = Math.max(region.lastIndexOf('<w:p ', at), region.lastIndexOf('<w:p>', at));
  const pEnd = region.indexOf('</w:p>', at) + '</w:p>'.length;
  const para = region.slice(pStart, pEnd);
  return region.slice(0, pStart) + setParagraphText(para, tag) + region.slice(pEnd);
}

// Bound to the methodology section: heading → start of the scanning phases.
const regStart = xml.indexOf('Audit Methodology and Criteria');
if (regStart === -1) throw new Error('Methodology section not found');
const regEnd = xml.indexOf('Planning', regStart);
if (regEnd === -1) throw new Error('Scanning phases (region end) not found');

let region = xml.slice(regStart, regEnd);
region = tagParagraph(region, 'Open Worldwide application Security Project (OWASP) Testing Framework', '{framework}');
region = tagParagraph(region, 'Non-Destructive Penetration Testing', '{activityType}');
region = tagParagraph(region, 'Announced', '{auditApproach}');
region = tagParagraph(region, 'The scope was to find out vulnerable areas', '{scanningIntro}');

xml = xml.slice(0, regStart) + region + xml.slice(regEnd);
zip.file('word/document.xml', xml);
fs.writeFileSync(templatePath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log('Methodology page-11 fields tagged: framework, activityType, auditApproach, scanningIntro');
