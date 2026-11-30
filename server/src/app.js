import express from "express";
import helmet from "helmet";
import { requireAuth } from "./middleware/auth.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { systemRouter } from "./modules/system/system.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { documentsRouter } from "./modules/documents/documents.routes.js";
import { conversationsRouter } from "./modules/conversations/conversations.routes.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(express.json({ limit: "100kb" }));

  const api = express.Router();
  api.use(apiLimiter);

  // Public
  api.use(systemRouter);

  // Authenticated. Everything below this line has req.user.
  api.use(requireAuth);
  api.use("/auth", authRouter);
  api.use("/documents", documentsRouter);
  api.use("/conversations", conversationsRouter);

  app.use("/api", api);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
