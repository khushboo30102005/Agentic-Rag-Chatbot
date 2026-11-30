import fs from "node:fs/promises";
import path from "node:path";

/**
 * Supported document types. The extension decides the type; the file's leading bytes must
 * then match it, so a renamed executable can't pass as a PDF.
 */
export const FILE_TYPES = {
  ".pdf": { type: "pdf", mime: "application/pdf", signature: "pdf" },
  ".docx": {
    type: "docx",
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    signature: "zip",
  },
  ".xlsx": {
    type: "xlsx",
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    signature: "zip",
  },
  ".pptx": {
    type: "pptx",
    mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    signature: "zip",
  },
  ".txt": { type: "txt", mime: "text/plain; charset=utf-8", signature: "text" },
  ".md": { type: "md", mime: "text/markdown; charset=utf-8", signature: "text" },
  ".markdown": { type: "md", mime: "text/markdown; charset=utf-8", signature: "text" },
  ".csv": { type: "csv", mime: "text/csv; charset=utf-8", signature: "text" },
};

export const TEXT_TYPES = new Set(["txt", "md", "csv"]);

export function getFileType(filename) {
  return FILE_TYPES[path.extname(filename).toLowerCase()] ?? null;
}

const SNIFF_BYTES = 8192;

async function readHead(filePath) {
  const handle = await fs.open(filePath, "r");
  try {
    const buf = Buffer.alloc(SNIFF_BYTES);
    const { bytesRead } = await handle.read(buf, 0, SNIFF_BYTES, 0);
    return buf.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

function looksLikeText(buf) {
  if (buf.includes(0)) return false; // NUL bytes => binary
  // Reject if decoding as UTF-8 produces replacement chars (allowing a truncated trailing sequence).
  const text = new TextDecoder("utf-8", { fatal: false }).decode(buf.subarray(0, Math.max(0, buf.length - 4)));
  return !text.includes("�");
}

/** Returns null when the content matches the declared type, otherwise a user-facing reason. */
export async function verifySignature(filePath, fileType) {
  const head = await readHead(filePath);
  if (head.length === 0) return "The file is empty.";
  switch (fileType.signature) {
    case "pdf":
      return head.subarray(0, 5).toString("latin1") === "%PDF-" ? null : "The file is not a valid PDF.";
    case "zip":
      return head[0] === 0x50 && head[1] === 0x4b && head[2] === 0x03 && head[3] === 0x04
        ? null
        : `The file is not a valid ${fileType.type.toUpperCase()} document.`;
    case "text":
      return looksLikeText(head) ? null : "The file does not appear to be UTF-8 text.";
    default:
      return "Unsupported file type.";
  }
}
