"""
Stage 1 PDF generator. Reads JSON Stage1ReportData from stdin, renders the docx
via the same docxtpl pipeline as generate_stage1.py, then converts to PDF via
Word COM (SaveAs2 wdFormatPDF). Streams PDF bytes to stdout.

Word must be installed on the host. On this dev box, Word is at:
  C:\\Program Files\\Microsoft Office\\Root\\Office16\\WINWORD.EXE
"""

from __future__ import annotations
import os, sys, io, json, tempfile
from contextlib import suppress

if hasattr(sys.stdout, "buffer"):
    sys.stdout = sys.stdout.buffer  # type: ignore[assignment]

os.environ.setdefault("MPLBACKEND", "Agg")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# Reuse the docx generator logic
import generate_stage1 as gen  # noqa: E402

import win32com.client as wc  # noqa: E402

WD_FORMAT_PDF = 17


def main() -> int:
    raw = sys.stdin.buffer.read()
    try:
        ctx = json.loads(raw.decode("utf-8"))
    except json.JSONDecodeError as e:
        sys.stderr.write(f"invalid JSON on stdin: {e}\n")
        return 2

    # Render docx into a temp file first.
    from docxtpl import DocxTemplate, InlineImage  # noqa: F401
    from docx.shared import Mm  # noqa: F401

    if not os.path.exists(gen.TEMPLATE):
        sys.stderr.write(f"template missing at {gen.TEMPLATE}\n")
        return 3

    # Same XML-escape sanitization as the docx generator: preserve raw
    # evidence_images blobs, sanitize the rest.
    raw_findings = ctx.get("findings") or []
    saved_imgs = [f.get("evidence_images", []) for f in raw_findings]
    ctx = gen._sanitize_value(ctx)
    for f, imgs in zip(ctx.get("findings") or [], saved_imgs):
        f["evidence_images"] = imgs

    doc = DocxTemplate(gen.TEMPLATE)
    temp_files: list[str] = []

    # Inline images: reuse helpers from gen
    findings = ctx.get("findings") or []
    for finding in findings:
        raw_imgs = finding.get("evidence_images") or []
        wrapped = []
        for img in raw_imgs:
            data = gen.decode_data_url(img)
            if data is None:
                continue
            tf = tempfile.NamedTemporaryFile(suffix=".png", delete=False)
            tf.write(data)
            tf.close()
            temp_files.append(tf.name)
            try:
                wrapped.append(InlineImage(doc, tf.name, width=Mm(gen.EVIDENCE_WIDTH_MM)))
            except Exception as e:
                sys.stderr.write(f"image wrap failed: {e}\n")
        finding["evidence_images"] = wrapped

    counts = ctx.get("counts") or {}
    chart_tf = tempfile.NamedTemporaryFile(suffix=".png", delete=False)
    chart_tf.close()
    temp_files.append(chart_tf.name)
    if gen.build_severity_chart_png(counts, chart_tf.name):
        ctx["chart_image"] = InlineImage(doc, chart_tf.name, width=Mm(gen.CHART_WIDTH_MM))
    else:
        ctx["chart_image"] = ""

    try:
        doc.render(ctx)
    except Exception as e:
        sys.stderr.write(f"docxtpl render failed: {e}\n")
        return 4

    docx_tf = tempfile.NamedTemporaryFile(suffix=".docx", delete=False)
    docx_tf.close()
    temp_files.append(docx_tf.name)
    doc.save(docx_tf.name)

    pdf_path = docx_tf.name.replace(".docx", ".pdf")
    temp_files.append(pdf_path)

    # Word COM conversion
    word = wc.gencache.EnsureDispatch("Word.Application")
    word.Visible = False
    try:
        word_doc = word.Documents.Open(docx_tf.name, ReadOnly=True)
        word_doc.SaveAs2(pdf_path, FileFormat=WD_FORMAT_PDF)
        word_doc.Close(SaveChanges=False)
    finally:
        word.Quit()

    with open(pdf_path, "rb") as fh:
        sys.stdout.write(fh.read())  # type: ignore[arg-type]

    for path in temp_files:
        with suppress(Exception):
            os.unlink(path)
    return 0


if __name__ == "__main__":
    sys.exit(main())
