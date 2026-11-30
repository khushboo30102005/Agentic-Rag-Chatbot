/**
 * POST JSON and consume a server-sent-events response with fetch (EventSource can't POST).
 * Calls onEvent(event, data) for each event. Rejects with { status, message } for HTTP errors,
 * and with an AbortError when `signal` aborts.
 */
export async function postSse(url, { body, signal, onEvent }) {
  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "text/event-stream" },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "include",
      signal,
    });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw { status: 0, message: "Unable to reach the server. Check your connection." };
  }

  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw { status: res.status, message: data?.message ?? "Something went wrong.", code: data?.code };
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    let sep;
    while ((sep = buffer.indexOf("\n\n")) !== -1) {
      const block = buffer.slice(0, sep);
      buffer = buffer.slice(sep + 2);
      let event = "message";
      const data = [];
      for (const line of block.split("\n")) {
        if (line.startsWith(":")) continue; // heartbeat comment
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
      }
      if (data.length) onEvent(event, JSON.parse(data.join("\n")));
    }
  }
}
