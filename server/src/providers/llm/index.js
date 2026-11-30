import { env } from "../../config/env.js";
import { OllamaLLMProvider } from "./ollama.js";
import { OpenAILLMProvider } from "./openai.js";
import { AnthropicLLMProvider } from "./anthropic.js";

/**
 * LLMProvider interface:
 *   name, model
 *   generate({ system, messages: [{role: "user"|"assistant", content}], temperature, maxTokens, signal })
 *     → { text, model, usage: { inputTokens, outputTokens } }
 *   stream({ ...same })  (async generator)
 *     yields { type: "text", text } … then { type: "done", model, usage }
 * Returns null when generation is disabled (LLM_PROVIDER=none).
 */
function create() {
  const common = { model: env.LLM_MODEL, timeoutMs: env.LLM_TIMEOUT_MS };
  switch (env.LLM_PROVIDER) {
    case "ollama":
      return new OllamaLLMProvider({ ...common, baseUrl: env.OLLAMA_BASE_URL });
    case "openai":
      return new OpenAILLMProvider({ ...common, baseUrl: env.OPENAI_BASE_URL, apiKey: env.OPENAI_API_KEY });
    case "anthropic":
      return new AnthropicLLMProvider({ ...common, apiKey: env.ANTHROPIC_API_KEY });
    default:
      return null;
  }
}

export const llm = create();
