import { extractText, getDocumentProxy } from "unpdf";
import { IngestionError } from "../errors.js";

/** One segment per page, so citations can point at a page number. */
export async function extractPdf(buffer) {
  let pdf;
  try {
    pdf = await getDocumentProxy(new Uint8Array(buffer));
  } catch (cause) {
    if (cause?.name === "PasswordException") {
      throw new IngestionError("extract", "The PDF is password-protected, so its text could not be read.", { cause });
    }
    throw new IngestionError("extract", "The PDF could not be opened. It may be damaged.", { cause });
  }
  try {
    const { text } = await extractText(pdf, { mergePages: false });
    return text.map((pageText, i) => ({ text: pageText, page: i + 1 }));
  } finally {
    await pdf.destroy?.();
  }
}
