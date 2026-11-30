import mammoth from "mammoth";
import { assertSafeZip } from "./zipGuard.js";
import { IngestionError } from "../errors.js";

export async function extractDocx(buffer) {
  assertSafeZip(buffer);
  try {
    const { value } = await mammoth.extractRawText({ buffer });
    return [{ text: value }];
  } catch (cause) {
    throw new IngestionError("extract", "The Word document could not be read. It may be damaged or encrypted.", { cause });
  }
}
