/**
 * Centralised access to client-side environment flags.
 *
 * VITE_MOCK_SERVICES: comma-separated services served from src/mocks/ instead of the API,
 * e.g. "chat" or "chat,documents,user". Use "all" for a fully offline UI. Development only.
 */
const mocked = new Set(
  (import.meta.env.VITE_MOCK_SERVICES ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
);

export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || "/api",
  isMocked: (service) => mocked.has("all") || mocked.has(service),
};
