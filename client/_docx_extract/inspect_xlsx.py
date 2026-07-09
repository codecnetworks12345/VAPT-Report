"""Inspect both Excel files - write output directly to file."""
from openpyxl import load_workbook

OUT = r"D:\VAPT Management Tool\_docx_extract\inspect_output2.txt"

def dump(out, path, label, max_rows=20, max_cols=30):
    out.write(f"\n{'='*80}\n{label}\n{'='*80}\n")
    wb = load_workbook(path, data_only=True, read_only=True)
    out.write(f"Sheets: {wb.sheetnames}\n")
    for sheet_name in wb.sheetnames:
        ws = wb[sheet_name]
        out.write(f"\n--- Sheet: {sheet_name!r} ({ws.max_row} rows x {ws.max_column} cols) ---\n")
        rows_to_show = min(ws.max_row, max_rows)
        cols_to_show = min(ws.max_column, max_cols)
        for r in range(1, rows_to_show + 1):
            row_vals = []
            for c in range(1, cols_to_show + 1):
                v = ws.cell(row=r, column=c).value
                if v is None:
                    v = ""
                s = str(v)
                if len(s) > 50:
                    s = s[:47] + "..."
                row_vals.append(s)
            out.write(f"  R{r:02d}: " + " | ".join(row_vals) + "\n")

with open(OUT, "w", encoding="utf-8") as out:
    dump(out, r"D:\VAPT Management Tool\Audit_Metadata_Format.xlsx", "AUDIT METADATA FORMAT", max_rows=20, max_cols=30)
    dump(out, r"D:\VAPT Management Tool\CNPL_Project_Management.xlsx", "CNPL PROJECT MANAGEMENT", max_rows=15, max_cols=30)

print("Done")
