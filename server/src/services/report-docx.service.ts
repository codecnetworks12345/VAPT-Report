import fs from 'node:fs';
import path from 'node:path';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import { htmlToBodyXml } from './report-html.service.js';
import type { ReportDto, ReportFindingDto } from './report.service.js';

const GOTHIC = '<w:rFonts w:ascii="Century Gothic" w:hAnsi="Century Gothic" w:cs="Century Gothic"/>';

function esc(s: string | null | undefined): string {
  return (s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Runs for a possibly multi-line value (newlines → Word line breaks). */
function valueRuns(text: string | null | undefined, extraRpr = ''): string {
  const lines = (text ?? '').split('\n');
  return lines
    .map((line, i) => {
      const br = i > 0 ? '<w:r><w:br/></w:r>' : '';
      return (
        br +
        `<w:r><w:rPr>${GOTHIC}<w:sz w:val="20"/><w:szCs w:val="20"/>${extraRpr}</w:rPr>` +
        `<w:t xml:space="preserve">${esc(line)}</w:t></w:r>`
      );
    })
    .join('');
}

/** A 2-column "label | value" info table (Century Gothic, dotted inner borders). */
function infoTable(pairs: Array<[string, string | null | undefined]>): string {
  const trs = pairs
    .map(([label, value]) => {
      const labelCell =
        '<w:tc><w:tcPr><w:tcW w:w="2160" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/><w:vAlign w:val="center"/></w:tcPr>' +
        '<w:p><w:pPr><w:spacing w:before="40" w:after="40"/></w:pPr>' +
        `<w:r><w:rPr>${GOTHIC}<w:b/><w:bCs/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr>` +
        `<w:t xml:space="preserve">${esc(label)}</w:t></w:r></w:p></w:tc>`;
      const valueCell =
        '<w:tc><w:tcPr><w:tcW w:w="6930" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>' +
        `<w:p><w:pPr><w:spacing w:before="40" w:after="40"/></w:pPr>${valueRuns(value)}</w:p></w:tc>`;
      return `<w:tr>${labelCell}${valueCell}</w:tr>`;
    })
    .join('');
  return (
    '<w:tbl><w:tblPr><w:tblW w:w="9090" w:type="dxa"/><w:tblInd w:w="108" w:type="dxa"/>' +
    '<w:tblBorders><w:top w:val="single" w:sz="18" w:space="0" w:color="000000"/>' +
    '<w:bottom w:val="single" w:sz="18" w:space="0" w:color="000000"/>' +
    '<w:insideH w:val="dotted" w:sz="4" w:space="0" w:color="D9D9D9"/>' +
    '<w:insideV w:val="dotted" w:sz="4" w:space="0" w:color="D9D9D9"/></w:tblBorders>' +
    '<w:tblLayout w:type="fixed"/></w:tblPr>' +
    '<w:tblGrid><w:gridCol w:w="2160"/><w:gridCol w:w="6930"/></w:tblGrid>' +
    `${trs}</w:tbl>`
  );
}

const SPACER = '<w:p/>';

/**
 * Build the raw OOXML for the "Detailed Observations" section — one block per
 * finding: a title heading, two info tables, a PoC header, then the PoC text and
 * evidence images (embedded into the docx via the HTML→OOXML converter).
 */
function buildDetailedObservations(findings: ReportFindingDto[], zip: PizZip): string {
  if (!findings.length) return SPACER;
  return findings
    .map((f) => {
      const title =
        '<w:p><w:pPr><w:spacing w:before="200" w:after="80"/></w:pPr>' +
        `<w:r><w:rPr>${GOTHIC}<w:b/><w:bCs/><w:color w:val="002060"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr>` +
        `<w:t xml:space="preserve">${esc(f.title)}</w:t></w:r></w:p>`;
      const info1 = infoTable([
        ['Severity', f.severity],
        ['CVE/CWE', f.cveCwe],
        ['CVSS', f.cvss],
        ['Affected Asset i.e. IP/URL/Application etc.', f.affectedAsset],
        ['New or Repeat observation', f.newOrRepeat],
      ]);
      const info2 = infoTable([
        ['Detailed observation', f.description],
        ['Impact', f.impact],
        // The long-form recommendation; fall back to the short one if unset.
        ['Recommendation', f.detailedRecommendation || f.recommendation],
        ['Reference', f.reference],
      ]);
      const pocHeader =
        '<w:p><w:pPr><w:spacing w:before="120" w:after="80"/></w:pPr>' +
        `<w:r><w:rPr>${GOTHIC}<w:b/><w:bCs/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr>` +
        '<w:t xml:space="preserve">References to Evidences / Proof of Concept</w:t></w:r></w:p>';
      const pocHtml =
        (f.pocText ? `<p>${esc(f.pocText).replace(/\n/g, '<br/>')}</p>` : '') +
        (f.evidenceImages ?? []).map((src) => `<p><img src="${src}"/></p>`).join('');
      const poc = pocHtml ? htmlToBodyXml(pocHtml, zip) : '';
      return title + info1 + SPACER + info2 + pocHeader + poc + SPACER;
    })
    .join('');
}

/**
 * Locate the prepped Word template. It lives at `server/template/` and is
 * resolved against a few candidate roots so it works whether the server runs
 * via tsx (cwd = server) or from the compiled `dist/` output.
 */
function templatePath(): string {
  const candidates = [
    path.resolve(process.cwd(), 'template/stage1-template.docx'),
    path.resolve(process.cwd(), '../template/stage1-template.docx'),
  ];
  if (process.env.REPORT_TEMPLATE_DIR) {
    candidates.unshift(path.resolve(process.env.REPORT_TEMPLATE_DIR, 'stage1-template.docx'));
  }
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) {
    throw new Error(`Report template not found. Looked in:\n${candidates.join('\n')}`);
  }
  return found;
}

/**
 * Fill `{Client Name}` / `[Client Name]` / `{Scope}` / `[Scope]` placeholders
 * (case- and space-insensitive) in catalog boilerplate with this report's
 * values. Runs on the value before docxtemplater sees it, so the braces are
 * never parsed as template tags.
 */
function fillPlaceholders(text: string, report: ReportDto): string {
  return text
    .replace(/[{[]\s*client[\s_]*name\s*[}\]]/gi, report.clientName ?? '')
    .replace(/[{[]\s*scope\s*[}\]]/gi, report.scope ?? '');
}

/** Map a persisted report to the template tags (cover page + Document Control). */
function coverData(report: ReportDto): Record<string, string> {
  const dynamic = (text: string | null | undefined) => fillPlaceholders(text ?? '', report);
  return {
    clientName: report.clientName ?? '',
    clientAddress: report.clientAddress ?? '',
    reportReleaseDate: report.reportReleaseDate ?? '',
    scope: report.scope ?? '',
    typeOfAssessment: report.auditTypes.join(', '),
    reportTypeCover: report.reportType ?? '',
    periodStart: report.periodStart ?? '',
    periodEnd: report.periodEnd ?? '',
    // ── Page 3 · Document Control ──
    documentId: report.documentId ?? '',
    // The control table's "Release date" / "Date of Issue"; fall back to the
    // cover's report release date so the cell isn't blank when only that is set.
    releaseDate: report.releaseDate || report.reportReleaseDate || '',
    spocName: report.spocName ?? '',
    spocDesignation: report.spocDesignation ?? '',
    spocEmail: report.spocEmail ?? '',
    // ── Page 6 · Letter for Reference ──
    // The letter is dated with the issue/release date.
    letterDate: report.releaseDate || report.reportReleaseDate || '',
    // ── Page 7 · Introduction (Summary, Objective & Approach) — from the methodology section ──
    // Catalog boilerplate may carry {Client Name}/{Scope} placeholders — filled
    // with this report's values at render time. The Summary paragraph replaces
    // the template's wholesale, so an empty saved value falls back to the
    // standard boilerplate.
    summary: dynamic(
      report.methodology?.summary ||
        `${report.clientName ?? ''} has assigned the task of carrying out Security audit for their assigned ${report.scope ?? ''} to CODEC Networks Pvt Ltd.`,
    ),
    objective: dynamic(report.methodology?.objective),
    // approach is now injected as raw OOXML (see {@approachContent}), not a tag.
    // ── Page 11 · Methodology Followed ──
    // framework / activityType / auditApproach are now injected as raw OOXML
    // (see {@frameworkContent} etc. in renderReportDocx), not plain-text tags.
    scanningIntro: dynamic(report.methodology?.scanningIntro),
    // ── Page 10 · Audit Activities and Timelines ──
    stage1Start: report.stage1Start ?? '',
    stage1Finish: report.stage1End ?? '',
    stage1Days: String(report.stage1Days ?? 0),
    stage2Start: report.stage2Start || '—',
    stage2Finish: report.stage2End || '—',
    // Stage 2 days show "—" until a Stage 2 window is set.
    stage2Days: report.stage2Start ? String(report.stage2Days ?? 0) : '—',
  };
}

/** Render the report into a filled .docx and return the buffer. */
export function renderReportDocx(report: ReportDto): Buffer {
  const content = fs.readFileSync(templatePath());
  const zip = new PizZip(content);
  // Build the rich "Scanning Methodology" body (page 11) and embed its images
  // into the zip — injected as raw XML via {@scanningContent}.
  const scanningContent = htmlToBodyXml(report.methodology?.scanningHtml, zip);
  // Framework / Activity Type / Audit Approach are rich-text fields too — render
  // their HTML (bullet lists etc.) as raw OOXML so they match the editor, with
  // no inherited yellow highlight. {Client Name}/{Scope} placeholders filled.
  const richMethodology = (html: string | null | undefined) =>
    htmlToBodyXml(fillPlaceholders(html ?? '', report), zip);
  const approachContent = richMethodology(report.methodology?.approach);
  const frameworkContent = richMethodology(report.methodology?.framework);
  const activityTypeContent = richMethodology(report.methodology?.activityType);
  const auditApproachContent = richMethodology(report.methodology?.auditApproach);
  // Detailed Observations raw XML — embeds evidence images into the zip, so it
  // must run before Docxtemplater snapshots the zip.
  const detailedObservations = buildDetailedObservations(report.findings ?? [], zip);
  const doc = new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true });
  doc.render({
    ...coverData(report),
    scanningContent,
    approachContent,
    frameworkContent,
    activityTypeContent,
    auditApproachContent,
    detailedObservations,
    // Executive Summary table — one row per finding (S. No auto-numbers).
    findings: (report.findings ?? []).map((f) => ({
      affectedAsset: f.affectedAsset ?? '',
      title: f.title ?? '',
      cveCwe: f.cveCwe ?? '',
      cvss: f.cvss ?? '',
      severity: f.severity ?? '',
      recommendation: f.recommendation ?? '',
      reference: f.reference ?? '',
      newOrRepeat: f.newOrRepeat ?? '',
    })),
    // "Tools / Software Used" — one row per saved report tool.
    tools: (report.tools ?? []).map((t) => ({
      name: t.name,
      version: t.version ?? '',
      source: t.source,
    })),
    // "Details of the Auditing team" — one row per saved member (S.No is
    // hardcoded text in this table, so we supply a zero-padded sequence).
    teamMembers: (report.teamMembers ?? []).map((m, i) => ({
      sno: String(i + 1).padStart(2, '0'),
      name: m.name,
      designation: m.designation ?? '',
      email: m.email ?? '',
      quals: m.quals ?? '',
      certInListed: m.certInListed ?? '',
    })),
    // "Scanning Methodology" phases (page 11) — title + bullet points each.
    phases: (report.scanningPhases ?? []).map((p) => ({
      title: p.title,
      points: (p.points ?? '').split('\n').filter((x) => x.trim()),
    })),
  });
  return doc.getZip().generate({ type: 'nodebuffer', compression: 'DEFLATE' });
}

/** Build a safe download filename for the report. */
export function reportFileName(report: ReportDto): string {
  const safe = (s: string) => s.replace(/[^a-zA-Z0-9 _-]/g, '').trim() || 'Report';
  return `${safe(report.reportType)} - ${safe(report.clientName)}.docx`;
}
