import { fetchJson } from "../../lib/http.js";
import { fetchStream, readSse } from "../../lib/streams.js";

/** Anthropic Messages API. The model is whatever LLM_MODEL names; nothing is hardcoded here. */
export class AnthropicLLMProvider {
  constructor({ apiKey, model, timeoutMs }) {
    this.name = "anthropic";
    this.apiKey = apiKey;
    this.model = model;
    this.timeoutMs = timeoutMs;
  }

  async generate({ system, messages, temperature, maxTokens, signal }) {
    const data = await fetchJson("https://api.anthropic.com/v1/messages", {
      service: "Anthropic messages",
      timeoutMs: this.timeoutMs,
      signal,
      headers: { "x-api-key": this.apiKey, "anthropic-version": "2023-06-01" },
      body: { model: this.model, system, messages, temperature, max_tokens: maxTokens },
    });
    const text = (data.content ?? [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("");
    return {
      text,
      model: data.model ?? this.model,
      usage: { inputTokens: data.usage?.input_tokens ?? 0, outputTokens: data.usage?.output_tokens ?? 0 },
    };
  }

  /** Messages API SSE: text arrives in content_block_delta events. Not yet tested against the live API. */
  async *stream({ system, messages, temperature, maxTokens, signal }) {
    const res = await fetchStream("https://api.anthropic.com/v1/messages", {
      service: "Anthropic messages",
      signal,
      headers: { "x-api-key": this.apiKey, "anthropic-version": "2023-06-01" },
      body: { model: this.model, system, messages, temperature, max_tokens: maxTokens, stream: true },
    });
    let model = this.model;
    const usage = { inputTokens: 0, outputTokens: 0 };
    for await (const { event, data } of readSse(res.body)) {
      if (event === "message_start") {
        model = data.message?.model ?? model;
        usage.inputTokens = data.message?.usage?.input_tokens ?? 0;
      } else if (event === "content_block_delta" && data.delta?.type === "text_delta") {
        yield { type: "text", text: data.delta.text };
      } else if (event === "message_delta") {
        usage.outputTokens = data.usage?.output_tokens ?? usage.outputTokens;
      } else if (event === "error") {
        throw new Error(`Anthropic stream error: ${data.error?.type ?? "unknown"}`);
      }
    }
    yield { type: "done", model, usage };
  }
}
