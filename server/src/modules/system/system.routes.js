import { Router } from "express";
import mongoose from "mongoose";
import { env } from "../../config/env.js";
import { ingestion } from "../../rag/ingestion.js";
import { embeddings } from "../../providers/embeddings/index.js";
import { llm } from "../../providers/llm/index.js";
import { vectorStore } from "../../providers/vectorstore/index.js";
import { FILE_TYPES } from "../documents/fileTypes.js";

/**
 * Public, non-sensitive service information: feature flags and provider/model *names*.
 * Never include credentials, base URLs or internal hosts here.
 */
export const systemRouter = Router();

systemRouter.get("/health", (_req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({
    status: dbUp ? "ok" : "degraded",
    features: {
      ingestion: ingestion.available,
      chat: ingestion.available,
      generation: Boolean(llm),
    },
    providers: {
      embedding: embeddings ? `${embeddings.name}:${embeddings.model}` : null,
      llm: llm ? `${llm.name}:${llm.model}` : null,
      vectorStore: vectorStore.name,
    },
    limits: {
      maxUploadBytes: env.maxUploadBytes,
      acceptedExtensions: Object.keys(FILE_TYPES),
    },
  });
});
