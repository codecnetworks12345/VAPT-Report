"""
Closure Audit Report generator (v1.X).

Reuses the Stage 1 generator's render logic but points docxtpl at the
Closure template (`templates/closure.docx`, a Jinja-marked clone of
`templates/stage1.docx` with the title-page "Type of Audit Report" cell
replaced by `{{ report_type }}`).

The incoming JSON payload follows the `ClosureReportData` shape:
  - Everything Stage 1 expected (client, scope, findings, counts, ...)
  - PLUS `report_type` (e.g. "Follow up and Closure Audit Report v1.2")
  - PLUS closure-specific fields (iterations_total, cleared,
    final_signoff_by, closure_date, clearance_certificate_id,
    closure_counts, iteration_history) — currently informational; future
    template versions can render dedicated closure blocks. The mapper
    pre-tags each finding's title with `[Final: <status>]` so the
    Executive Summary table already reflects closure outcomes.

Usage (manual):
  cat data.json | python generate_closure.py > closure.docx
"""

from __future__ import annotations
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))

import generate_stage1 as g1  # type: ignore  # noqa: E402

g1.TEMPLATE = os.path.join(HERE, "templates", "closure.docx")


if __name__ == "__main__":
    sys.exit(g1.main())
