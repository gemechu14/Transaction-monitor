import type { CellValue } from "exceljs";

/** A sheet as text: each row with its number in the file, so problems can point to it. */
export interface SheetRow {
  row: number;
  cells: string[];
}
export interface TextSheet {
  /** "APIs", or the file's name for a CSV. */
  name: string;
  rows: SheetRow[];
}

/** A cell as the person sees it: links and styled text as text, dates as 2027-06-30, formulas as their result. */
function cellText(value: CellValue | undefined): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "" : value.toISOString().slice(0, 10);
  if (typeof value !== "object") return String(value);
  if ("richText" in value) return value.richText.map((part) => part.text).join("");
  if ("hyperlink" in value) return cellText(value.text as CellValue);
  if ("result" in value) return cellText(value.result as CellValue);
  return "";
}

/** Rows of a CSV. Quoted cells may hold commas, quotes and line breaks. */
export function parseCsv(source: string): SheetRow[] {
  const text = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  // Excel writes semicolons in some regions: whichever the header line has more of.
  const header = text.split("\n").find((line) => /api name/i.test(line)) ?? "";
  const comma = (header.match(/;/g)?.length ?? 0) > (header.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: SheetRow[] = [];
  let cells: string[] = [];
  let cell = "";
  let quoted = false;
  const endCell = () => {
    cells.push(cell);
    cell = "";
  };
  const endRow = () => {
    endCell();
    rows.push({ row: rows.length + 1, cells });
    cells = [];
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === comma) endCell();
    else if (c === "\n") endRow();
    else cell += c;
  }
  if (cell || cells.length) endRow();
  return rows;
}

/** Every sheet of an Excel file, or a CSV as one sheet. */
export async function readFileSheets(file: File): Promise<TextSheet[]> {
  if (/\.csv$/i.test(file.name)) return [{ name: file.name, rows: parseCsv(await file.text()) }];
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await file.arrayBuffer());
  return workbook.worksheets.map((ws) => {
    const rows: SheetRow[] = [];
    ws.eachRow((row, number) => {
      const values = row.values as CellValue[];
      rows.push({ row: number, cells: Array.from({ length: Math.max(values.length - 1, 0) }, (_, i) => cellText(values[i + 1])) });
    });
    return { name: ws.name, rows };
  });
}
