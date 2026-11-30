/**
 * fetch + JSON with a timeout. Errors carry `status` and a short body excerpt for server logs.
 * They are never sent to clients as-is: callers translate them into user-facing messages.
 */
export class UpstreamError extends Error {
  constructor(message, { status, service, body, cause } = {}) {
    super(message, { cause });
    this.name = "UpstreamError";
    this.status = status;
    this.service = service;
    this.body = body;
  }
}

export async function fetchJson(url, { method = "POST", headers = {}, body, timeoutMs = 60_000, service, signal } = {}) {
  const timeout = AbortSignal.timeout(timeoutMs);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: { "content-type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: combined,
    });
  } catch (err) {
    const reason = timeout.aborted ? "timed out" : signal?.aborted ? "was cancelled" : "could not connect";
    throw new UpstreamError(`${service ?? "Upstream"} request ${reason}`, { service, status: 0, cause: err });
  }
  const text = await res.text();
  if (!res.ok) {
    throw new UpstreamError(`${service ?? "Upstream"} responded ${res.status}`, {
      service,
      status: res.status,
      body: text.slice(0, 500),
    });
  }
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new UpstreamError(`${service ?? "Upstream"} returned invalid JSON`, { service, status: res.status });
  }
}
