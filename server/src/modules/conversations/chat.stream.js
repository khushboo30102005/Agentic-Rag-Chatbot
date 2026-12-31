import { env } from "../../config/env.js";
import { llm } from "../../providers/llm/index.js";
import { prepareAnswer, FollowUpSplitter, isNotFoundAnswer } from "../../rag/answer.js";
import { recordUsage } from "../usage/usage.service.js";
import { loadHistory, saveAssistantMessage } from "./conversations.service.js";
import { UpstreamError } from "../../lib/http.js";
import { logger } from "../../lib/logger.js";

/*
 * Server-sent events protocol (one JSON object per event):
 *   start   { userMessage }                 the stored user message
 *   sources { sources }                     retrieved passages (may be empty)
 *   delta   { text }                        answer text, in order
 *   done    { message }                     the stored assistant message (authoritative final text)
 *   error   { message, assistantMessage? }  generation failed; the error is stored on the message
 */

const HEARTBEAT_MS = 15_000;

function openSse(res) {
  res.status(200).set({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no", // disable proxy buffering (nginx)
  });
  res.flushHeaders();
  const send = (event, data) => {
    if (!res.writableEnded) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };
  // Comment lines keep proxies from closing the connection while a slow model warms up.
  const heartbeat = setInterval(() => !res.writableEnded && res.write(": ping\n\n"), HEARTBEAT_MS);
  const close = () => {
    clearInterval(heartbeat);
    if (!res.writableEnded) res.end();
  };
  return { send, close };
}

function userFacingError(err) {
  if (err instanceof UpstreamError) {
    if (err.message.includes("timed out")) return "The AI model took too long to respond. Please try again.";
    if (err.service?.includes("embeddings")) return "The search service is unavailable right now. Please try again shortly.";
    return "The AI service is unavailable right now. Please try again shortly.";
  }
  return "Something went wrong while generating the answer. Please try again.";
}

/**
 * Stream an answer to `userMessage` and persist it. Never throws: once SSE has started, every
 * outcome is reported as an event.
 */
export async function streamAnswer({ req, res, userId, conversation, userMessage }) {
  const { send, close } = openSse(res);
  const abort = new AbortController();
  // The client went away (stop button, navigation, closed tab): stop generating.
  res.on("close", () => {
    if (!res.writableFinished) abort.abort(new Error("client disconnected"));
  });

  send("start", { userMessage });

  const splitter = new FollowUpSplitter();
  let sources = [];
  try {
    const history = await loadHistory(userId, conversation._id, userMessage.createdAt);
    const prepared = await prepareAnswer({ userId, question: userMessage.content, history });
    sources = prepared.sources ?? prepared.final.sources;
    send("sources", { sources });

    if (prepared.final) {
      send("delta", { text: prepared.final.content });
      const message = await saveAssistantMessage(userId, conversation._id, {
        content: prepared.final.content,
        sources,
        grounded: prepared.final.grounded,
      });
      send("done", { message });
      return;
    }

    const signal = AbortSignal.any([abort.signal, AbortSignal.timeout(env.LLM_TIMEOUT_MS)]);
    let final = null;
    for await (const chunk of llm.stream({ ...prepared.request, signal })) {
      if (chunk.type === "text") {
        const safe = splitter.push(chunk.text);
        if (safe) send("delta", { text: safe });
      } else if (chunk.type === "done") {
        final = chunk;
      }
    }

    const { content, followUps } = splitter.finish();
    if (final) {
      await recordUsage({
        userId,
        kind: "generation",
        purpose: "answer",
        provider: llm.name,
        model: final.model,
        inputTokens: final.usage.inputTokens,
        outputTokens: final.usage.outputTokens,
      });
    }
    // Retrieval can return passages that turn out not to answer the question; don't show those.
    const notFound = isNotFoundAnswer(content);
    const message = await saveAssistantMessage(userId, conversation._id, {
      content: content || "I couldn't produce an answer from the retrieved passages.",
      sources: notFound ? [] : sources,
      followUps,
      grounded: !notFound,
      model: final?.model ?? llm.model,
    });
    send("done", { message });
  } catch (err) {
    if (abort.signal.aborted) {
      // Keep what was generated so far, marked as stopped.
      const partial = splitter.finish().content;
      await saveAssistantMessage(userId, conversation._id, {
        content: partial,
        sources,
        grounded: sources.length > 0,
        status: "stopped",
      }).catch((e) => logger.warn("Failed to save stopped message", { err: e }));
      return;
    }
    logger.error("Answer generation failed", {
      conversationId: String(conversation._id),
      service: err.service,
      status: err.status,
      body: err.body,
      err,
    });
    const errorText = userFacingError(err);
    const assistantMessage = await saveAssistantMessage(userId, conversation._id, {
      content: splitter.finish().content,
      sources,
      status: "error",
      error: errorText,
    }).catch(() => null);
    send("error", { message: errorText, assistantMessage });
  } finally {
    close();
  }
}
