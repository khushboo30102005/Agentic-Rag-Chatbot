import path from "node:path";
import { z } from "zod";

const optionalUrl = z.string().url().optional().or(z.literal("").transform(() => undefined));
const optionalSecret = z.string().optional().transform((v) => v || undefined);

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1).default("mongodb://127.0.0.1:27017/rag_platform"),

  // "dev" injects a fixed local identity until real authentication lands (Phase 5).
  AUTH_MODE: z.enum(["dev", "jwt"]).default("dev"),

  STORAGE_DRIVER: z.enum(["local"]).default("local"),
  STORAGE_LOCAL_ROOT: z.string().default("./storage"),
  MAX_UPLOAD_MB: z.coerce.number().positive().max(200).default(25),

  // --- Embeddings -----------------------------------------------------------
  EMBEDDING_PROVIDER: z.enum(["ollama", "openai", "none"]).default("ollama"),
  EMBEDDING_MODEL: z.string().default("nomic-embed-text"),
  EMBEDDING_BATCH_SIZE: z.coerce.number().int().min(1).max(256).default(16),

  // --- LLM ------------------------------------------------------------------
  LLM_PROVIDER: z.enum(["ollama", "openai", "anthropic", "none"]).default("ollama"),
  LLM_MODEL: z.string().default("qwen2.5:3b"),
  LLM_TEMPERATURE: z.coerce.number().min(0).max(2).default(0.2),
  LLM_MAX_TOKENS: z.coerce.number().int().min(64).max(8192).default(800),
  LLM_TIMEOUT_MS: z.coerce.number().int().min(5000).default(180_000),

  // --- Provider endpoints and credentials (server-side only, never logged) --
  OLLAMA_BASE_URL: z.string().url().default("http://127.0.0.1:11434"),
  OPENAI_BASE_URL: z.string().url().default("https://api.openai.com/v1"),
  OPENAI_API_KEY: optionalSecret,
  ANTHROPIC_API_KEY: optionalSecret,

  // --- Vector store ---------------------------------------------------------
  VECTOR_STORE: z.enum(["mongo", "qdrant"]).default("mongo"),
  QDRANT_URL: optionalUrl,
  QDRANT_API_KEY: optionalSecret,

  // --- Knowledge base defaults (per-user overrides arrive with Settings, Phase 5)
  CHUNK_SIZE: z.coerce.number().int().min(200).max(8000).default(1000),
  CHUNK_OVERLAP: z.coerce.number().int().min(0).max(2000).default(150),
  RETRIEVAL_TOP_K: z.coerce.number().int().min(1).max(20).default(5),
  // Cosine similarity cut-off. Model-specific: 0.6 was calibrated for nomic-embed-text, where
  // on-topic hits scored 0.73–0.81 and off-topic questions at most 0.55. Re-check it if you change models.
  RETRIEVAL_MIN_SCORE: z.coerce.number().min(-1).max(1).default(0.6),

  INGESTION_CONCURRENCY: z.coerce.number().int().min(1).max(8).default(1),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment configuration:", z.treeifyError(parsed.error));
  process.exit(1);
}

const raw = parsed.data;

function fail(message) {
  console.error(`Configuration error: ${message}`);
  process.exit(1);
}

if (raw.NODE_ENV === "production" && raw.AUTH_MODE === "dev") fail("AUTH_MODE=dev is not allowed in production.");
if (raw.CHUNK_OVERLAP >= raw.CHUNK_SIZE) fail("CHUNK_OVERLAP must be smaller than CHUNK_SIZE.");
if ((raw.EMBEDDING_PROVIDER === "openai" || raw.LLM_PROVIDER === "openai") && !raw.OPENAI_API_KEY)
  fail("OPENAI_API_KEY is required when an OpenAI provider is selected.");
if (raw.LLM_PROVIDER === "anthropic" && !raw.ANTHROPIC_API_KEY)
  fail("ANTHROPIC_API_KEY is required when LLM_PROVIDER=anthropic.");
if (raw.VECTOR_STORE === "qdrant" && !raw.QDRANT_URL) fail("QDRANT_URL is required when VECTOR_STORE=qdrant.");

export const env = {
  ...raw,
  isProd: raw.NODE_ENV === "production",
  storageRoot: path.resolve(raw.STORAGE_LOCAL_ROOT),
  maxUploadBytes: Math.round(raw.MAX_UPLOAD_MB * 1024 * 1024),
};
