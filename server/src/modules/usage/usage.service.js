import { Usage } from "./usage.model.js";
import { logger } from "../../lib/logger.js";

/** Best-effort usage recording; never fails the operation it measures. */
export async function recordUsage(entry) {
  try {
    await Usage.create(entry);
  } catch (err) {
    logger.warn("Failed to record usage", { kind: entry.kind, err });
  }
}
