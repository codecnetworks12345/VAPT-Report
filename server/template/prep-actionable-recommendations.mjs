/**
 * One-time template prep — make the "Actionable Recommendations" list (page 14)
 * data-driven from the saved findings.
 *
 * The section ships with ~11 hardcoded "Title – recommendation" bullets (a
 * numbered list, numId 6). This collapses them into a docxtemplater paragraph
 * loop that emits one bullet per finding:  {title} – {recommendation}
 * (the short, Executive-Summary recommendation). The loop open/close tags sit in
 * their own paragraphs (removed on render) so each finding gets its own
 * correctly-numbered list item.
 *
 * Idempotent: re-running after a successful prep is a no-op.
 *   node template/prep-actionable-recommendations.mjs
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

if (xml.includes('{title} – {recommendation}')) {
  console.log('Actionable Recommendations already looped — nothing to do.');
  process.exit(0);
}

const heading = xml.indexOf('Actionable Recommendations', 250000);
if (heading === -1) throw new Error('Actionable Recommendations section not found');

// Consecutive numbered-list (numId 6) paragraphs after the heading = the bullets.
const paras = [...xml.matchAll(/<w:p\b[^>]*>[\s\S]*?<\/w:p>/g)];
const list = paras.filter((p) => p.index > heading && p[0].includes('w:numId w:val="6"'));
if (list.length < 2) throw new Error(`Expected the recommendation bullets, found ${list.length}`);

// Build the loop body from the first bullet: swap its text for the tags, drop
// the yellow "fill me in" highlight for clean output.
let loopItem = list[0][0]
  .replace(/<w:highlight w:val="yellow"\/>/g, '')
  .replace(
    /<w:t[^>]*>[\s\S]*?<\/w:t>/,
    '<w:t xml:space="preserve">{title} – {recommendation}</w:t>',
  );

const openPara = '<w:p><w:r><w:t xml:space="preserve">{#findings}</w:t></w:r></w:p>';
const closePara = '<w:p><w:r><w:t xml:space="preserve">{/findings}</w:t></w:r></w:p>';

const firstStart = list[0].index;
const lastEnd = list[list.length - 1].index + list[list.length - 1][0].length;
xml = xml.slice(0, firstStart) + openPara + loopItem + closePara + xml.slice(lastEnd);

zip.file('word/document.xml', xml);
fs.writeFileSync(templatePath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log('Actionable Recommendations converted to a {#findings} paragraph-loop:', templatePath);
