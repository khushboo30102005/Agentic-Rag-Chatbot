import ExcelJS from "exceljs";
import { assertSafeZip } from "./zipGuard.js";
import { IngestionError } from "../errors.js";

/**
 * Tables become one line per row, written as "Header: value; Header: value". Each line then
 * carries its own column context, so a retrieved chunk still makes sense out of the grid.
 */
export function rowsToText(rows) {
  const nonEmpty = rows.filter((r) => r.some((c) => String(c ?? "").trim()));
  if (!nonEmpty.length) return "";
  const [header, ...body] = nonEmpty;
  const names = header.map((h, i) => String(h ?? "").trim() || `Column ${i + 1}`);
  if (!body.length) return names.join("; ");
  return body
    .map((row) =>
      names
        .map((name, i) => {
          const v = String(row[i] ?? "").trim();
          return v ? `${name}: ${v}` : null;
        })
        .filter(Boolean)
        .join("; "),
    )
    .filter(Boolean)
    .join("\n");
}

/** Minimal RFC 4180 parser: quoted fields, escaped quotes, CRLF. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') inQuotes = false;
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) rows.push([...row, field]);
  return rows;
}

export function extractCsv(buffer) {
  const text = buffer.toString("utf8").replace(/^﻿/, "");
  return [{ text: rowsToText(parseCsv(text)) }];
}

function cellText(value) {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object") {
    if (value.richText) return value.richText.map((r) => r.text).join("");
    if ("result" in value) return cellText(value.result); // formula
    if (value.text != null) return String(value.text); // hyperlink
    if (value.error) return "";
    return "";
  }
  return String(value);
}

/** One segment per worksheet. */
export async function extractXlsx(buffer) {
  assertSafeZip(buffer);
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(buffer);
  } catch (cause) {
    throw new IngestionError("extract", "The spreadsheet could not be read. It may be damaged or password-protected.", {
      cause,
    });
  }
  const segments = [];
  wb.eachSheet((sheet) => {
    const rows = [];
    sheet.eachRow({ includeEmpty: false }, (row) => {
      const values = Array.isArray(row.values) ? row.values.slice(1) : []; // exceljs rows are 1-based
      rows.push(values.map(cellText));
    });
    const text = rowsToText(rows);
    if (text) segments.push({ text, location: `Sheet: ${sheet.name}` });
  });
  return segments;
}
