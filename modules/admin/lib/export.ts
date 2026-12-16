"use client";

/**
 * Turns admin table rows into downloadable files: CSV, Excel (.xlsx), PDF and JSON.
 * Everything runs in the browser. The PDF and Excel libraries load only when used.
 */

export type ExportFormat = "csv" | "xlsx" | "pdf" | "json";
export type ExportValue = string | number | boolean | null | undefined;

export interface ExportColumn<T> {
  label: string;
  value: (row: T) => ExportValue;
}

export interface ExportJob<T> {
  title: string;
  /** Short name used in the file name, for example "users". */
  dataset: string;
  columns: ExportColumn<T>[];
  rows: T[];
  exportedBy: string;
}

export const FORMAT_LABELS: Record<ExportFormat, { label: string; extension: string; hint: string }> = {
  csv: { label: "CSV", extension: "csv", hint: "Opens in Excel, Google Sheets and analysis tools" },
  xlsx: { label: "Excel", extension: "xlsx", hint: "A spreadsheet with a bold header row" },
  pdf: { label: "PDF", extension: "pdf", hint: "A printable report with a table" },
  json: { label: "JSON", extension: "json", hint: "Structured data for scripts and other systems" },
};

function stamp() {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
}

function text(value: ExportValue) {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function matrix<T>(job: ExportJob<T>) {
  return job.rows.map((row) => job.columns.map((column) => column.value(row)));
}

/** The CSV text for a job. Exported so its safety rules can be tested. */
export function csvText<T>(job: Pick<ExportJob<T>, "columns" | "rows">) {
  const cell = (value: ExportValue) => {
    let raw = text(value);
    // Stops spreadsheet apps from running a value as a formula.
    if (/^[=+\-@\t\r]/.test(raw) && typeof value === "string") raw = `'${raw}`;
    return /[",\r\n]/.test(raw) ? `"${raw.replace(/"/g, '""')}"` : raw;
  };
  const rows = job.rows.map((row) => job.columns.map((column) => cell(column.value(row))).join(","));
  return [job.columns.map((column) => cell(column.label)).join(","), ...rows].join("\r\n");
}

function toCsv<T>(job: ExportJob<T>) {
  // The byte order mark makes Excel read the file as UTF-8.
  return new Blob([`﻿${csvText(job)}`], { type: "text/csv;charset=utf-8" });
}

function toJson<T>(job: ExportJob<T>) {
  const rows = job.rows.map((row) => Object.fromEntries(job.columns.map((column) => [column.label, column.value(row) ?? null])));
  const body = { title: job.title, exportedAt: new Date().toISOString(), exportedBy: job.exportedBy, count: rows.length, rows };
  return new Blob([JSON.stringify(body, null, 2)], { type: "application/json" });
}

const xml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    // Characters XML can't hold.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");

function columnName(index: number) {
  let name = "";
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
  return name;
}

async function toXlsx<T>(job: ExportJob<T>) {
  const { strToU8, zipSync } = await import("fflate");
  const rows = [job.columns.map((column) => column.label as ExportValue), ...matrix(job)];
  const sheetRows = rows
    .map((row, rowIndex) => {
      const cells = row
        .map((value, columnIndex) => {
          const ref = `${columnName(columnIndex)}${rowIndex + 1}`;
          const style = rowIndex === 0 ? ' s="1"' : "";
          if (typeof value === "number" && Number.isFinite(value)) return `<c r="${ref}"${style}><v>${value}</v></c>`;
          return `<c r="${ref}" t="inlineStr"${style}><is><t xml:space="preserve">${xml(text(value))}</t></is></c>`;
        })
        .join("");
      return `<row r="${rowIndex + 1}">${cells}</row>`;
    })
    .join("");
  const widths = job.columns
    .map((column, index) => {
      const longest = Math.max(column.label.length, ...rows.slice(1, 200).map((row) => text(row[index]).length));
      return `<col min="${index + 1}" max="${index + 1}" width="${Math.min(60, Math.max(10, longest + 2))}" customWidth="1"/>`;
    })
    .join("");
  const sheetName = xml(job.title.replace(/[[\]:*?/\\]/g, " ").slice(0, 31) || "Export");

  const files = {
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${sheetName}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>`,
    "xl/worksheets/sheet1.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths}</cols><sheetData>${sheetRows}</sheetData></worksheet>`,
  };

  const zipped = zipSync(Object.fromEntries(Object.entries(files).map(([name, content]) => [name, strToU8(content)])));
  return new Blob([zipped as BlobPart], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

/** Reads a theme colour as RGB, so the PDF uses the same brand colour as the app. */
function themeRgb(variable: string, fallback: [number, number, number]): [number, number, number] {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d");
    if (!context) return fallback;
    context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(variable).trim() || "transparent";
    context.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
    return a ? [r, g, b] : fallback;
  } catch {
    return fallback;
  }
}

async function toPdf<T>(job: ExportJob<T>) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const wide = job.columns.length > 5;
  const doc = new jsPDF({ orientation: wide ? "landscape" : "portrait", unit: "pt", format: "a4" });
  const primary = themeRgb("--primary-solid", [79, 70, 229]);
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(`Skill-Verse · ${job.title}`, 40, 44);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(110);
  doc.text(`${job.rows.length} ${job.rows.length === 1 ? "row" : "rows"} · exported ${new Date().toLocaleString()} by ${job.exportedBy}`, 40, 60);

  autoTable(doc, {
    startY: 74,
    head: [job.columns.map((column) => column.label)],
    body: matrix(job).map((row) => row.map((value) => text(value).slice(0, 400))),
    styles: { fontSize: job.columns.length > 9 ? 6.5 : 8, cellPadding: 4, overflow: "linebreak", valign: "top" },
    headStyles: { fillColor: primary, textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [246, 246, 248] },
    margin: { left: 40, right: 40, bottom: 40 },
    didDrawPage: () => {
      doc.setFontSize(8);
      doc.setTextColor(140);
      doc.text(`Page ${doc.getNumberOfPages()} · Confidential: Skill-Verse admin export`, pageWidth - 40, doc.internal.pageSize.getHeight() - 20, { align: "right" });
    },
  });

  return doc.output("blob");
}

export async function exportRows<T>(job: ExportJob<T>, format: ExportFormat) {
  const blob = format === "csv" ? toCsv(job) : format === "json" ? toJson(job) : format === "xlsx" ? await toXlsx(job) : await toPdf(job);
  save(blob, `skill-verse_${job.dataset}_${stamp()}.${FORMAT_LABELS[format].extension}`);
}
