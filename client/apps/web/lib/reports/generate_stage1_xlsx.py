"""
Stage 1 Excel exporter. Reads JSON Stage1ReportData on stdin, writes an xlsx
with the Executive Summary findings table + severity counts + scope assets to
stdout.
"""

from __future__ import annotations
import io, json, sys
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

if hasattr(sys.stdout, "buffer"):
    sys.stdout = sys.stdout.buffer  # type: ignore[assignment]

SEVERITY_FILLS = {
    "Critical": "DC2626",
    "High": "EA580C",
    "Medium": "F59E0B",
    "Low": "3B82F6",
    "Informational": "64748B",
}

THIN = Side(style="thin", color="DDDDDD")
BORDER = Border(top=THIN, bottom=THIN, left=THIN, right=THIN)
HEADER_FILL = PatternFill(start_color="0F172A", end_color="0F172A", fill_type="solid")
HEADER_FONT = Font(bold=True, color="FFFFFF", size=10)
TITLE_FONT = Font(bold=True, size=13, color="0F172A")


def autosize(ws, max_widths: dict[int, int]) -> None:
    for col_idx, w in max_widths.items():
        ws.column_dimensions[get_column_letter(col_idx)].width = min(60, w + 2)


def main() -> int:
    raw = sys.stdin.buffer.read()
    try:
        ctx = json.loads(raw.decode("utf-8"))
    except json.JSONDecodeError as e:
        sys.stderr.write(f"invalid JSON: {e}\n")
        return 2

    wb = Workbook()

    # ── Sheet 1: Executive Summary findings ──────────────────────────────
    ws = wb.active
    ws.title = "Executive Summary"
    ws.cell(1, 1, "Executive Summary — Findings").font = TITLE_FONT
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=9)

    headers = [
        "S. No",
        "Affected Asset",
        "Vulnerability / Observation",
        "CVE / CWE",
        "CVSS",
        "Severity",
        "Recommendation",
        "Reference",
        "New / Repeat",
    ]
    for col, h in enumerate(headers, start=1):
        c = ws.cell(3, col, h)
        c.font = HEADER_FONT
        c.fill = HEADER_FILL
        c.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
        c.border = BORDER

    widths = {i: len(h) for i, h in enumerate(headers, start=1)}

    findings = ctx.get("findings") or []
    for row_idx, f in enumerate(findings, start=4):
        values = [
            row_idx - 3,
            f.get("affected_asset", ""),
            f.get("title", ""),
            f.get("cve_cwe", ""),
            f.get("cvss", ""),
            f.get("severity", ""),
            f.get("recommendation", ""),
            f.get("reference", ""),
            f.get("new_or_repeat", ""),
        ]
        for col, v in enumerate(values, start=1):
            c = ws.cell(row_idx, col, v)
            c.alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)
            c.border = BORDER
            if col == 6:  # Severity column
                sev_color = SEVERITY_FILLS.get(str(v), None)
                if sev_color:
                    c.fill = PatternFill(start_color=sev_color, end_color=sev_color, fill_type="solid")
                    c.font = Font(bold=True, color="FFFFFF")
            widths[col] = max(widths[col], min(60, len(str(v))))

    ws.row_dimensions[3].height = 22
    for row in range(4, 4 + len(findings)):
        ws.row_dimensions[row].height = 50
    autosize(ws, widths)
    ws.freeze_panes = "A4"

    # ── Sheet 2: Severity Counts ─────────────────────────────────────────
    sc = wb.create_sheet("Severity Counts")
    sc.cell(1, 1, "Stage 1 — Severity Distribution").font = TITLE_FONT
    counts = ctx.get("counts") or {}
    sc.cell(3, 1, "Severity").font = HEADER_FONT
    sc.cell(3, 2, "Count").font = HEADER_FONT
    sc.cell(3, 1).fill = HEADER_FILL
    sc.cell(3, 2).fill = HEADER_FILL
    sc.cell(3, 1).border = BORDER
    sc.cell(3, 2).border = BORDER
    pairs = [
        ("Critical", counts.get("critical", 0)),
        ("High", counts.get("high", 0)),
        ("Medium", counts.get("medium", 0)),
        ("Low", counts.get("low", 0)),
        ("Informational", counts.get("info", 0)),
    ]
    for i, (label, val) in enumerate(pairs, start=4):
        c1 = sc.cell(i, 1, label)
        c2 = sc.cell(i, 2, val)
        c1.font = Font(bold=True)
        sev_color = SEVERITY_FILLS.get(label, None)
        if sev_color:
            c1.fill = PatternFill(start_color=sev_color, end_color=sev_color, fill_type="solid")
            c1.font = Font(bold=True, color="FFFFFF")
        c1.border = BORDER
        c2.border = BORDER
        c2.alignment = Alignment(horizontal="right")
    sc.column_dimensions["A"].width = 18
    sc.column_dimensions["B"].width = 12

    # ── Sheet 3: Scope Assets ────────────────────────────────────────────
    sa = wb.create_sheet("Scope Assets")
    sa.cell(1, 1, "Engagement Scope").font = TITLE_FONT
    scope_headers = [
        "S. No",
        "Asset Description",
        "Criticality",
        "Internal IP",
        "URL",
        "Public IP",
        "Location",
        "Hash",
        "Version",
        "Other",
    ]
    for col, h in enumerate(scope_headers, start=1):
        c = sa.cell(3, col, h)
        c.font = HEADER_FONT
        c.fill = HEADER_FILL
        c.border = BORDER
        c.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
    sa_widths = {i: len(h) for i, h in enumerate(scope_headers, start=1)}
    for row_idx, a in enumerate(ctx.get("scope_assets") or [], start=4):
        vals = [
            row_idx - 3,
            a.get("description", ""),
            a.get("criticality", ""),
            a.get("internal_ip", ""),
            a.get("url", ""),
            a.get("public_ip", ""),
            a.get("location", ""),
            a.get("hash", ""),
            a.get("version", ""),
            a.get("other", ""),
        ]
        for col, v in enumerate(vals, start=1):
            c = sa.cell(row_idx, col, v)
            c.border = BORDER
            c.alignment = Alignment(horizontal="left", vertical="top", wrap_text=True)
            sa_widths[col] = max(sa_widths[col], min(40, len(str(v))))
    autosize(sa, sa_widths)
    sa.freeze_panes = "A4"

    buf = io.BytesIO()
    wb.save(buf)
    sys.stdout.write(buf.getvalue())  # type: ignore[arg-type]
    return 0


if __name__ == "__main__":
    sys.exit(main())
