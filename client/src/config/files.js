/** Client-side hints only. The server enforces the real limits and checks file signatures. */
export const ACCEPTED_EXTENSIONS = [".pdf", ".docx", ".txt", ".md", ".markdown", ".csv", ".xlsx", ".pptx"];
export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;

/** Display metadata per file type. Colours are muted so the table stays calm. */
export const FILE_TYPE_META = {
  pdf: { label: "PDF", tone: "text-[#b42318] bg-[#fef3f2]" },
  docx: { label: "DOCX", tone: "text-[#1d4ed8] bg-[#eff4ff]" },
  xlsx: { label: "XLSX", tone: "text-[#067647] bg-[#ecfdf3]" },
  pptx: { label: "PPTX", tone: "text-[#b54708] bg-[#fffaeb]" },
  csv: { label: "CSV", tone: "text-[#067647] bg-[#ecfdf3]" },
  md: { label: "MD", tone: "text-accent-700 bg-accent-50" },
  txt: { label: "TXT", tone: "text-ink-muted bg-subtle" },
};

export const TEXT_PREVIEW_TYPES = new Set(["txt", "md", "csv"]);

export function fileExtension(name) {
  const i = name.lastIndexOf(".");
  return i === -1 ? "" : name.slice(i).toLowerCase();
}
