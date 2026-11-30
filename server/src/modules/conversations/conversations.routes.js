import { Router } from "express";
import { z } from "zod";
import { rateLimit } from "express-rate-limit";
import { validate, validateObjectId } from "../../middleware/validate.js";
import { ingestion } from "../../rag/ingestion.js";
import { HttpError } from "../../lib/HttpError.js";
import * as service from "./conversations.service.js";
import { streamAnswer } from "./chat.stream.js";

const listQuery = z.object({
  q: z.string().trim().max(120).optional().transform((v) => v || undefined),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
const createBody = z.object({ title: z.string().trim().max(120).optional() });
const renameBody = z.object({
  title: z.string().trim().min(1, "Title cannot be empty.").max(120, "Title must be 120 characters or fewer."),
});
const messageBody = z.object({
  content: z.string().trim().min(1, "Message cannot be empty.").max(4000, "Message is too long (max 4,000 characters)."),
});

const messageLimiter = rateLimit({
  windowMs: 60_000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) => `user:${req.user.id}`,
  message: { message: "You're sending messages too quickly. Please wait a moment." },
});

function requireAssistant() {
  if (!ingestion.available) {
    throw new HttpError(503, "The assistant isn't available: no embedding provider is configured.", {
      code: "CHAT_UNAVAILABLE",
    });
  }
}

export const conversationsRouter = Router();
conversationsRouter.param("id", (req, res, next) => validateObjectId("id")(req, res, next));
conversationsRouter.param("messageId", (req, res, next) => validateObjectId("messageId")(req, res, next));

conversationsRouter.get("/", validate({ query: listQuery }), async (req, res) => {
  res.json(await service.listConversations(req.user.id, req.query));
});

conversationsRouter.post("/", validate({ body: createBody }), async (req, res) => {
  res.status(201).json(await service.createConversation(req.user.id, req.body));
});

conversationsRouter.get("/:id", async (req, res) => {
  const { conversation, messages } = await service.getConversationWithMessages(req.user.id, req.params.id);
  res.json({ ...conversation.toJSON(), messages });
});

conversationsRouter.patch("/:id", validate({ body: renameBody }), async (req, res) => {
  res.json(await service.renameConversation(req.user.id, req.params.id, req.body.title));
});

conversationsRouter.delete("/:id", async (req, res) => {
  await service.deleteConversation(req.user.id, req.params.id);
  res.status(204).end();
});

/** Ask a question in a conversation. Responds with a server-sent-events stream (see chat.stream.js). */
conversationsRouter.post("/:id/messages", messageLimiter, validate({ body: messageBody }), async (req, res) => {
  requireAssistant();
  const conversation = await service.findOwnedConversation(req.user.id, req.params.id);
  const userMessage = await service.addUserMessage(req.user.id, conversation, req.body.content);
  await streamAnswer({ req, res, userId: req.user.id, conversation, userMessage });
});

/** Replace the latest answer (after an error, a stop, or to try again). Also streams. */
conversationsRouter.post("/:id/messages/:messageId/regenerate", messageLimiter, async (req, res) => {
  requireAssistant();
  const conversation = await service.findOwnedConversation(req.user.id, req.params.id);
  const userMessage = await service.takeLastExchange(req.user.id, conversation, req.params.messageId);
  await streamAnswer({ req, res, userId: req.user.id, conversation, userMessage });
});
