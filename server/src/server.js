import mongoose from "mongoose";
import { env } from "./config/env.js";
import { createApp } from "./app.js";
import { logger } from "./lib/logger.js";

// Strip $-prefixed operators from query filters built from user input.
mongoose.set("sanitizeFilter", true);
mongoose.set("strictQuery", true);

async function main() {
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  logger.info("Connected to MongoDB");

  const { ingestion } = await import("./rag/ingestion.js");
  const recovered = await ingestion.recover();
  logger.info("Ingestion ready", {
    enabled: ingestion.available,
    embedding: `${env.EMBEDDING_PROVIDER}:${env.EMBEDDING_MODEL}`,
    llm: `${env.LLM_PROVIDER}:${env.LLM_MODEL}`,
    vectorStore: env.VECTOR_STORE,
    requeued: recovered,
  });

  const server = createApp().listen(env.PORT, () => {
    logger.info(`API listening on http://localhost:${env.PORT}`, { env: env.NODE_ENV, auth: env.AUTH_MODE });
  });

  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down`);
    server.close();
    await mongoose.disconnect();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  logger.error("Failed to start server", { err });
  process.exit(1);
});
