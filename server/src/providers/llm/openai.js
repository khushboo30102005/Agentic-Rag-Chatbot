import { fetchJson } from "../../lib/http.js";
import { fetchStream, readSse } from "../../lib/streams.js";

/** Any OpenAI-compatible /chat/completions endpoint. */
export class OpenAILLMProvider {
  constructor({ baseUrl, apiKey, model, timeoutMs }) {
    this.name = "openai";
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.apiKey = apiKey;
    this.model = model;
    this.timeoutMs = timeoutMs;
  }

  async generate({ system, messages, temperature, maxTokens, signal }) {
    const data = await fetchJson(`${this.baseUrl}/chat/completions`, {
      service: "OpenAI chat",
      timeoutMs: this.timeoutMs,
      signal,
      headers: { authorization: `Bearer ${this.apiKey}` },
      body: {
        model: this.model,
        messages: [{ role: "system", content: system }, ...messages],
        temperature,
        max_tokens: maxTokens,
      },
    });
    return {
      text: data.choices?.[0]?.message?.content ?? "",
      model: data.model ?? this.model,
      usage: { inputTokens: data.usage?.prompt_tokens ?? 0, outputTokens: data.usage?.completion_tokens ?? 0 },
    };
  }

  /** SSE stream of chat.completion.chunk objects, ending with "[DONE]". Not yet tested against a live API. */
  async *stream({ system, messages, temperature, maxTokens, signal }) {
    const res = await fetchStream(`${this.baseUrl}/chat/completions`, {
      service: "OpenAI chat",
      signal,
      headers: { authorization: `Bearer ${this.apiKey}` },
      body: {
        model: this.model,
        messages: [{ role: "system", content: system }, ...messages],
        temperature,
        max_tokens: maxTokens,
        stream: true,
        stream_options: { include_usage: true },
      },
    });
    let model = this.model;
    let usage = { inputTokens: 0, outputTokens: 0 };
    for await (const { data } of readSse(res.body)) {
      if (data === "[DONE]") break;
      if (typeof data !== "object") continue;
      model = data.model ?? model;
      const text = data.choices?.[0]?.delta?.content;
      if (text) yield { type: "text", text };
      if (data.usage) usage = { inputTokens: data.usage.prompt_tokens ?? 0, outputTokens: data.usage.completion_tokens ?? 0 };
    }
    yield { type: "done", model, usage };
  }
}
