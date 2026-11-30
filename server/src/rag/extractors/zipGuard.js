import { unzipSync } from "fflate";
import { IngestionError } from "../errors.js";

const MAX_ENTRIES = 5000;
const MAX_UNCOMPRESSED_BYTES = 300 * 1024 * 1024;
const MAX_RATIO = 200; // uncompressed / compressed

/**
 * Inspect an OOXML (zip) container's directory without decompressing anything, and reject
 * archives that would expand to an unreasonable size (zip bombs) before any parser touches them.
 */
export function assertSafeZip(buffer) {
  let entries = 0;
  let total = 0;
  try {
    unzipSync(buffer, {
      filter(file) {
        entries++;
        total += file.originalSize;
        return false; // read headers only
      },
    });
  } catch (cause) {
    throw new IngestionError("extract", "The file is damaged or is not a valid Office document.", { cause });
  }
  if (entries > MAX_ENTRIES || total > MAX_UNCOMPRESSED_BYTES || total / Math.max(buffer.length, 1) > MAX_RATIO) {
    throw new IngestionError("extract", "The file expands to an unsafe size and was not processed.");
  }
}

/** Decompress only the entries whose names match `predicate`. Call assertSafeZip first. */
export function readZipEntries(buffer, predicate) {
  return unzipSync(buffer, { filter: (f) => predicate(f.name) });
}
