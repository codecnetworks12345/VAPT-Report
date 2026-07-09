"""
Follow-up Audit Report generator (v1.1+).

Reuses the Stage 1 generator's render logic but points docxtpl at the
Follow-up template (`templates/followup.docx`, a Jinja-marked clone of
`templates/stage1.docx` with the title-page "Type of Audit Report" cell
replaced by `{{ report_type }}`).

The incoming JSON payload follows the `FollowUpReportData` shape:
  - Everything Stage 1 expected (client, scope, findings, counts, ...)
  - PLUS `report_type` (e.g. "Follow up Audit Report v1.1")
  - PLUS `iteration`, `retest_counts`, `retest_window` (currently informational
    — the template doesn't render dedicated retest blocks yet; status is
    already pre-tagged into each finding's title by the TS mapper.)

Usage (manual):
  cat data.json | python generate_followup.py > followup.docx
"""

from __future__ import annotations
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))

# Reuse the Stage 1 generator's core entry by importing it. The Stage 1 module
# reads stdin / writes stdout, so we just need to point it at our template.
# Simplest: hoist the shared logic by overriding TEMPLATE before main runs.

import generate_stage1 as g1  # type: ignore  # noqa: E402

g1.TEMPLATE = os.path.join(HERE, "templates", "followup.docx")


if __name__ == "__main__":
    sys.exit(g1.main())
