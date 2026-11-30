import { apiClient } from "./apiClient";
import { env } from "../lib/env";
import { ACCEPTED_EXTENSIONS, MAX_FILE_SIZE_BYTES } from "../config/files";

/**
 * Server capabilities and limits. The fallback is used only if the request fails:
 * it disables features rather than assuming they exist.
 */
const FALLBACK = {
  status: "unknown",
  features: { ingestion: false, chat: false },
  limits: { maxUploadBytes: MAX_FILE_SIZE_BYTES, acceptedExtensions: ACCEPTED_EXTENSIONS },
};

let cached;

export function getCapabilities() {
  if (env.isMocked("documents") || env.isMocked("system")) {
    return Promise.resolve({ ...FALLBACK, status: "demo", features: { ingestion: true, chat: true } });
  }
  cached ??= apiClient
    .get("/health")
    .then(({ data }) => data)
    .catch((err) => {
      cached = undefined; // retry on next call
      return { ...FALLBACK, error: err.message };
    });
  return cached;
}
