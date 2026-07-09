import { parse, type HTMLElement, type Node } from 'node-html-parser';
import { imageSize } from 'image-size';
import type PizZip from 'pizzip';

/**
 * Minimal HTML → Word (OOXML body fragment) converter for the rich Scanning
 * Methodology editor. Supports paragraphs, line breaks, bold/italic/underline,
 * bullet & numbered lists, headings, and base64 images (embedded into the docx
 * media + relationships). Returns OOXML `<w:p>…</w:p>` paragraphs suitable for
 * injection via docxtemplater's raw-XML tag ({@scanningContent}).
 */

const EMU_PER_PX = 9525; // 96 dpi
const MAX_WIDTH_EMU = 5486400; // ~6 inches

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

interface Fmt {
  b?: boolean;
  i?: boolean;
  u?: boolean;
}

/** Map a CSS text-align to a Word <w:jc> value. */
function alignFromStyle(el: HTMLElement): string {
  const style = el.getAttribute('style') ?? '';
  const m = /text-align:\s*(left|center|right|justify)/i.exec(style);
  if (!m) return '';
  const a = m[1]!.toLowerCase();
  return a === 'justify' ? 'both' : a;
}

/** Image alignment from CKEditor image-style classes; images default to center. */
function imageAlign(el: HTMLElement): string {
  const cls = el.getAttribute('class') ?? '';
  if (/image-style-(?:block-)?align-left/.test(cls)) return 'left';
  if (/image-style-(?:block-)?align-right/.test(cls)) return 'right';
  return 'center';
}

/** Build a <w:pPr> with optional alignment + extra props. */
function pPrWith(align: string, extra = ''): string {
  const jc = align ? `<w:jc w:val="${align}"/>` : '';
  return jc || extra ? `<w:pPr>${jc}${extra}</w:pPr>` : '';
}

/** Add an image part + relationship to the zip, return its r:id. */
function addImageRel(zip: PizZip, mediaName: string): string {
  const relsPath = 'word/_rels/document.xml.rels';
  const file = zip.file(relsPath);
  let rels = file ? file.asText() : '<?xml version="1.0"?><Relationships></Relationships>';
  let n = 1;
  while (rels.includes(`Id="rIdHtmlImg${n}"`)) n++;
  const rId = `rIdHtmlImg${n}`;
  const rel =
    `<Relationship Id="${rId}" ` +
    `Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" ` +
    `Target="media/${mediaName}"/>`;
  rels = rels.replace('</Relationships>', `${rel}</Relationships>`);
  zip.file(relsPath, rels);
  return rId;
}

// Numbering id for editor bullet lists. Registered into word/numbering.xml on
// demand so bullets render the report's ➢ → o → ▪ hierarchy (matching the
// template's own body lists) instead of a plain dot.
const HTML_BULLET_NUMID = '950';

/** Register the arrow-bullet numbering definition in word/numbering.xml (idempotent). */
function ensureBulletNumbering(zip: PizZip): void {
  const path = 'word/numbering.xml';
  const file = zip.file(path);
  if (!file) return; // template always ships a numbering part
  let xml = file.asText();
  if (xml.includes(`w:numId="${HTML_BULLET_NUMID}"`)) return;
  // ➢ (Wingdings F0D8) → o → ▪ (Wingdings F0A7), cycling per nesting level.
  const glyphs = [
    { c: String.fromCharCode(0xf0d8), font: 'Wingdings' },
    { c: 'o', font: 'Courier New' },
    { c: String.fromCharCode(0xf0a7), font: 'Wingdings' },
  ];
  const levels = Array.from({ length: 9 }, (_, i) => {
    const g = glyphs[i % glyphs.length]!;
    return (
      `<w:lvl w:ilvl="${i}"><w:start w:val="1"/><w:numFmt w:val="bullet"/>` +
      `<w:lvlText w:val="${g.c}"/><w:lvlJc w:val="left"/>` +
      `<w:rPr><w:rFonts w:ascii="${g.font}" w:hAnsi="${g.font}" w:hint="default"/></w:rPr></w:lvl>`
    );
  }).join('');
  const abstract =
    `<w:abstractNum w:abstractNumId="${HTML_BULLET_NUMID}">` +
    `<w:multiLevelType w:val="hybridMultilevel"/>${levels}</w:abstractNum>`;
  // Schema order: all <w:abstractNum> elements must precede the <w:num> elements.
  const firstNum = xml.indexOf('<w:num ');
  if (firstNum !== -1) xml = xml.slice(0, firstNum) + abstract + xml.slice(firstNum);
  else xml = xml.replace('</w:numbering>', `${abstract}</w:numbering>`);
  const num = `<w:num w:numId="${HTML_BULLET_NUMID}"><w:abstractNumId w:val="${HTML_BULLET_NUMID}"/></w:num>`;
  xml = xml.replace('</w:numbering>', `${num}</w:numbering>`);
  zip.file(path, xml);
}

export function htmlToBodyXml(html: string | null | undefined, zip: PizZip): string {
  if (!html || !html.trim()) return '';
  ensureBulletNumbering(zip);
  const root = parse(html);
  let imgSeq = 0;
  let docPrId = 90000;
  const stamp = Date.now();

  function rPr(fmt: Fmt): string {
    if (!fmt.b && !fmt.i && !fmt.u) return '';
    return `<w:rPr>${fmt.b ? '<w:b/>' : ''}${fmt.i ? '<w:i/>' : ''}${
      fmt.u ? '<w:u w:val="single"/>' : ''
    }</w:rPr>`;
  }

  function textRun(text: string, fmt: Fmt): string {
    if (!text) return '';
    return `<w:r>${rPr(fmt)}<w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;
  }

  function imageRun(src: string): string {
    const m = /^data:image\/([a-zA-Z]+);base64,(.+)$/.exec((src || '').trim());
    if (!m) return '';
    const ext = m[1]!.toLowerCase() === 'jpg' ? 'jpeg' : m[1]!.toLowerCase();
    const buf = Buffer.from(m[2]!, 'base64');
    let w = 400;
    let h = 300;
    try {
      const d = imageSize(buf);
      if (d.width && d.height) {
        w = d.width;
        h = d.height;
      }
    } catch {
      // keep fallback size
    }
    let cx = w * EMU_PER_PX;
    let cy = h * EMU_PER_PX;
    if (cx > MAX_WIDTH_EMU) {
      cy = Math.round((cy * MAX_WIDTH_EMU) / cx);
      cx = MAX_WIDTH_EMU;
    }
    imgSeq += 1;
    const mediaName = `imageHtml${stamp}_${imgSeq}.${ext}`;
    zip.file(`word/media/${mediaName}`, buf);
    const rId = addImageRel(zip, mediaName);
    const id = (docPrId += 1);
    return (
      `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">` +
      `<wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="Image${id}"/>` +
      `<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">` +
      `<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
      `<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">` +
      `<pic:nvPicPr><pic:cNvPr id="${id}" name="Image${id}"/><pic:cNvPicPr/></pic:nvPicPr>` +
      `<pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
      `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>` +
      `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
      `</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`
    );
  }

  function tagOf(node: Node): string {
    return (node as HTMLElement).rawTagName?.toLowerCase() ?? '';
  }

  // Build runs for inline content.
  function inlineRuns(node: Node, fmt: Fmt): string {
    if (node.nodeType === 3) return textRun((node as unknown as { text: string }).text, fmt);
    const tag = tagOf(node);
    if (tag === 'br') return '<w:r><w:br/></w:r>';
    if (tag === 'img') return imageRun((node as HTMLElement).getAttribute('src') ?? '');
    const nf: Fmt = { ...fmt };
    if (tag === 'b' || tag === 'strong') nf.b = true;
    if (tag === 'i' || tag === 'em') nf.i = true;
    if (tag === 'u') nf.u = true;
    return (node as HTMLElement).childNodes.map((c) => inlineRuns(c, nf)).join('');
  }

  const para = (runs: string, pPr = ''): string => `<w:p>${pPr}${runs}</w:p>`;
  const out: string[] = [];

  // Render a list (and any nested lists) with proper indentation. Bullets sit
  // further in than numbered items, and each nesting level adds more indent.
  function walkList(listEl: HTMLElement, ordered: boolean, level: number) {
    const numId = ordered ? '2' : HTML_BULLET_NUMID;
    const ilvl = Math.min(level, 8);
    const left = (ordered ? 540 : 1080) + level * 540;
    for (const li of listEl.childNodes) {
      if (tagOf(li) !== 'li') continue;
      const liEl = li as HTMLElement;
      const inlineKids = liEl.childNodes.filter((c) => !/^(ul|ol)$/.test(tagOf(c)));
      const nested = liEl.childNodes.filter((c) => /^(ul|ol)$/.test(tagOf(c)));
      const runs = inlineKids.map((c) => inlineRuns(c, {})).join('');
      out.push(
        para(
          runs,
          `<w:pPr><w:numPr><w:ilvl w:val="${ilvl}"/><w:numId w:val="${numId}"/></w:numPr>` +
            `<w:ind w:left="${left}" w:hanging="360"/></w:pPr>`,
        ),
      );
      for (const nl of nested) walkList(nl as HTMLElement, tagOf(nl) === 'ol', level + 1);
    }
  }

  function walkBlock(node: Node) {
    if (node.nodeType === 3) {
      const t = (node as unknown as { text: string }).text;
      if (t && t.trim()) out.push(para(textRun(t, {})));
      return;
    }
    const tag = tagOf(node);
    const el = node as HTMLElement;
    if (!tag) return;
    if (tag === 'ul' || tag === 'ol') {
      walkList(el, tag === 'ol', 0);
      return;
    }
    if (tag === 'p' || tag === 'div') {
      const runs = el.childNodes.map((c) => inlineRuns(c, {})).join('');
      out.push(para(runs, pPrWith(alignFromStyle(el))));
      return;
    }
    if (/^h[1-6]$/.test(tag)) {
      const runs = el.childNodes.map((c) => inlineRuns(c, { b: true })).join('');
      out.push(para(runs, pPrWith(alignFromStyle(el), '<w:spacing w:before="120" w:after="60"/>')));
      return;
    }
    if (tag === 'img') {
      out.push(para(imageRun(el.getAttribute('src') ?? ''), pPrWith('center')));
      return;
    }
    if (tag === 'figure') {
      // CKEditor wraps block images as <figure class="image"><img/><figcaption/></figure>.
      const img = el.querySelector('img');
      const align = imageAlign(el);
      if (img) out.push(para(imageRun(img.getAttribute('src') ?? ''), pPrWith(align)));
      const cap = el.querySelector('figcaption');
      if (cap && cap.text.trim()) out.push(para(textRun(cap.text, { i: true }), pPrWith('center')));
      return;
    }
    if (tag === 'br') {
      out.push(para('<w:r><w:br/></w:r>'));
      return;
    }
    // Unknown container: recurse if it has block children, else one paragraph.
    const hasBlock = el.childNodes.some((c) => /^(p|div|ul|ol|h[1-6])$/.test(tagOf(c)));
    if (hasBlock) {
      el.childNodes.forEach(walkBlock);
    } else {
      const runs = el.childNodes.map((c) => inlineRuns(c, {})).join('');
      if (runs) out.push(para(runs));
    }
  }

  root.childNodes.forEach(walkBlock);
  return out.join('');
}
