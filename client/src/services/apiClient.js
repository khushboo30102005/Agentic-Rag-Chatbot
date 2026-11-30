import axios from "axios";
import { env } from "../lib/env";

/**
 * Shared axios instance. Auth headers and token refresh are added in Phase 5.
 * Errors are normalised to { status, message, code?, details?, name? } so the UI never shows
 * raw server internals. Cancelled requests keep name "CanceledError" so callers can ignore them.
 */
export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  withCredentials: true,
  timeout: 60_000,
});

async function readErrorBody(data) {
  // Blob responses (file downloads) carry their JSON error as a Blob.
  if (data instanceof Blob) {
    try {
      return JSON.parse(await data.text());
    } catch {
      return null;
    }
  }
  return data;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (axios.isCancel(error)) return Promise.reject({ name: "CanceledError", message: "Request cancelled." });
    const status = error.response?.status ?? 0;
    const body = await readErrorBody(error.response?.data);
    const message =
      body?.message ||
      (status === 0 ? "Unable to reach the server. Check your connection." : "Something went wrong.");
    return Promise.reject({ status, message, code: body?.code, details: body?.details });
  },
);

export const isCanceled = (err) => err?.name === "CanceledError" || err?.name === "AbortError";
