/**
 * One-time template prep — replace the Scanning Methodology body (the
 * {scanningIntro} paragraph + the {#phases} loop) with a single raw-XML
 * placeholder {@scanningContent}, fed by the rich-text editor's HTML.
 *
 * The "Scanning Methodology" heading above it is kept. Idempotent.
 *   node template/prep-scanning-richtext.mjs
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

if (xml.includes('{@scanningContent}')) {
  console.log('Scanning rich-text placeholder already present — nothing to do.');
  process.exit(0);
}

const introAt = xml.indexOf('{scanningIntro}');
if (introAt === -1) throw new Error('{scanningIntro} not found (run prep-methodology-fields first)');
const introStart = Math.max(xml.lastIndexOf('<w:p ', introAt), xml.lastIndexOf('<w:p>', introAt));

const phasesAt = xml.indexOf('{/phases}');
if (phasesAt === -1) throw new Error('{/phases} not found (run prep-scanning-phases first)');
const phasesEnd = xml.indexOf('</w:p>', phasesAt) + '</w:p>'.length;

const placeholder =
  '<w:p><w:r><w:t xml:space="preserve">{@scanningContent}</w:t></w:r></w:p>';

xml = xml.slice(0, introStart) + placeholder + xml.slice(phasesEnd);
zip.file('word/document.xml', xml);
fs.writeFileSync(templatePath, zip.generate({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log('Scanning Methodology body replaced with {@scanningContent} placeholder.');
