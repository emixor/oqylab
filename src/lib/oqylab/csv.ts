// ============================================================
// CSV export (W5) — BOM + ";" delimiter for Russian Excel +
// formula-injection guard (leading = + - @ gets a ' prefix).
// ============================================================

export function csvEscape(value: string | number | null | undefined): string {
  let s = value === null || value === undefined ? "" : String(value);
  // formula-injection guard
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  if (/[";\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
  return s;
}

export function toCsv(rows: Array<Array<string | number | null | undefined>>): string {
  const body = rows.map((r) => r.map(csvEscape).join(";")).join("\r\n");
  return "\uFEFF" + body; // BOM so Excel opens UTF-8 correctly
}

export function downloadCsv(filename: string, rows: Array<Array<string | number | null | undefined>>) {
  const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
