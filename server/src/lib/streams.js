import { UpstreamError } from "./http.js";

/**
 * POST and return a streaming Response, or throw UpstreamError (with a body excerpt for logs).
 * `signal` should combine the caller's cancellation with an overall timeout.
 */
export async function fetchStream(url, { headers = {}, body, signal, service }) {
  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (signal?.aborted) throw signal.reason ?? err;
    throw new UpstreamError(`${service} request could not connect`, { service, status: 0, cause: err });
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new UpstreamError(`${service} responded ${res.status}`, { service, status: res.status, body: text.slice(0, 500) });
  }
  return res;
}

/** Yield complete lines from a streamed response body (handles chunks split mid-line). */
export async function* readLines(body) {
  const decoder = new TextDecoder();
  let buffer = "";
  for await (const chunk of body) {
    buffer += decoder.decode(chunk, { stream: true });
    let nl;
    while ((nl = buffer.indexOf("\n")) !== -1) {
      yield buffer.slice(0, nl).replace(/\r$/, "");
      buffer = buffer.slice(nl + 1);
    }
  }
  buffer += decoder.decode();
  if (buffer) yield buffer;
}

/** Parse a server-sent-events stream into { event, data } objects (data JSON-parsed when possible). */
export async function* readSse(body) {
  let event = "message";
  let data = [];
  for await (const line of readLines(body)) {
    if (line === "") {
      if (data.length) {
        const raw = data.join("\n");
        let parsed = raw;
        try {
          parsed = JSON.parse(raw);
        } catch {
          /* keep raw string, e.g. "[DONE]" */
        }
        yield { event, data: parsed };
      }
      event = "message";
      data = [];
    } else if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
  }
}
