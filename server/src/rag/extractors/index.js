import { extractPdf } from "./pdf.js";
import { extractDocx } from "./docx.js";
import { extractPptx } from "./pptx.js";
import { extractCsv, extractXlsx } from "./tabular.js";

const extractText = (buffer) => [{ text: buffer.toString("utf8").replace(/^﻿/, "") }];

const EXTRACTORS = {
  pdf: extractPdf,
  docx: extractDocx,
  pptx: extractPptx,
  xlsx: extractXlsx,
  csv: extractCsv,
  txt: extractText,
  md: extractText,
};

/**
 * Extract text from a document buffer.
 * Returns segments: [{ text, page?, location? }]. `page` is a PDF page or slide number.
 */
export async function extract(fileType, buffer) {
  const fn = EXTRACTORS[fileType];
  if (!fn) throw new Error(`No extractor for file type: ${fileType}`);
  return fn(buffer);
}
