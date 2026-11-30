import { fetchJson } from "../../lib/http.js";
import { fetchStream, readLines } from "../../lib/streams.js";

export class OllamaLLMProvider {
  constructor({ baseUrl, model, timeoutMs }) {
    this.name = "ollama";
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.model = model;
    this.timeoutMs = timeoutMs;
  }

  async generate({ system, messages, temperature, maxTokens, signal }) {
    const data = await fetchJson(`${this.baseUrl}/api/chat`, {
      service: "Ollama chat",
      timeoutMs: this.timeoutMs,
      signal,
      body: {
        model: this.model,
        stream: false,
        messages: [{ role: "system", content: system }, ...messages],
        options: { temperature, num_predict: maxTokens, num_ctx: 8192 },
      },
    });
    return {
      text: data.message?.content ?? "",
      model: this.model,
      usage: { inputTokens: data.prompt_eval_count ?? 0, outputTokens: data.eval_count ?? 0 },
    };
  }

  /** Ollama streams newline-delimited JSON objects. */
  async *stream({ system, messages, temperature, maxTokens, signal }) {
    const res = await fetchStream(`${this.baseUrl}/api/chat`, {
      service: "Ollama chat",
      signal,
      body: {
        model: this.model,
        stream: true,
        messages: [{ role: "system", content: system }, ...messages],
        options: { temperature, num_predict: maxTokens, num_ctx: 8192 },
      },
    });
    for await (const line of readLines(res.body)) {
      if (!line.trim()) continue;
      const evt = JSON.parse(line);
      if (evt.error) throw new Error(`Ollama stream error: ${evt.error}`);
      if (evt.message?.content) yield { type: "text", text: evt.message.content };
      if (evt.done) {
        yield {
          type: "done",
          model: this.model,
          usage: { inputTokens: evt.prompt_eval_count ?? 0, outputTokens: evt.eval_count ?? 0 },
        };
      }
    }
  }
}
