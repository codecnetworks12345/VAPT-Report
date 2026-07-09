/**
 * One-time template prep — make the scanning-methodology phases (page 11) dynamic.
 *
 * The 6 hardcoded phases (each: a numbered title on list numId=2 + bullet points
 * on list numId=8) are collapsed into a nested docxtemplater loop:
 *
 *   [numId=2]  {#phases}{title}      ← phase title (auto-numbered 1..N)
 *   [plain]    {#points}             ← inner loop open (removed at render)
 *   [numId=8]  {.}                   ← one bullet, repeats per point
 *   [plain]    {/points}             ← inner loop close (removed)
 *   [plain]    {/phases}             ← outer loop close (removed)
 *
 * Idempotent.
 *   node template/prep-scanning-phases.mjs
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

if (xml.includes('{#phases}')) {
  console.log('Scanning phases already looped — nothing to do.');
  process.exit(0);
}

// Phases block: first numId=2 paragraph after the scanning-intro, through the
// last bullet of the Reporting phase.
// The scanning-intro paragraph is already tagged {scanningIntro} by the earlier
// methodology prep; the phases block begins right after it.
const introEnd = xml.indexOf('{scanningIntro}');
if (introEnd === -1) throw new Error('{scanningIntro} anchor not found (run prep-methodology-fields first)');
const num2 = xml.indexOf('<w:numId w:val="2"', introEnd);
if (num2 === -1) throw new Error('First phase title (numId=2) not found');
const blockStart = Math.max(xml.lastIndexOf('<w:p ', num2), xml.lastIndexOf('<w:p>', num2));

const lastBullet = xml.indexOf('Share the report with relevant stakeholders');
if (lastBullet === -1) throw new Error('Last phase bullet not found');
const blockEnd = xml.indexOf('</w:p>', lastBullet) + '</w:p>'.length;

const block = xml.slice(blockStart, blockEnd);
const paras = [...block.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map((m) => m[0]);
const titlePara = paras.find((p) => /<w:numId w:val="2"\s*\/>/.test(p) || p.includes('<w:numId w:val="2"'));
const bulletPara = paras.find((p) => p.includes('<w:numId w:val="8"'));
if (!titlePara || !bulletPara) throw new Error('Could not find title/bullet template paragraphs');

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
const plainPara = (tag) => `<w:p><w:r><w:t xml:space="preserve">${tag}</w:t></w:r></w:p>`;

// {#phases} sits in its own paragraph (not inlined with {title}) so the title's
// numbered-list formatting is preserved on every phase.
const loopBlock =
  plainPara('{#phases}') +
  setParagraphText(titlePara, '{title}') +
  plainPara('{#points}') +
  setParagraphText(bulletPara, '{.}') +
  plainPara('{/points}') +
  plainPara('{/phases}');

xml = xml.slice(0, blockStart) + loopBlock + xml.slice(blockEnd);
zip.file('word/document.xml', xml);
fs.writeFileSync(templatePath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log('Scanning phases converted to a nested {#phases}/{#points} loop.');
