import multer from "multer";
import { env } from "../config/env.js";
import { HttpError } from "../lib/HttpError.js";
import { logger } from "../lib/logger.js";

export function notFoundHandler(_req, _res, next) {
  next(HttpError.notFound("Endpoint not found."));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  if (err instanceof multer.MulterError) {
    const tooLarge = err.code === "LIMIT_FILE_SIZE";
    err = new HttpError(
      tooLarge ? 413 : 400,
      tooLarge ? `File exceeds the ${env.MAX_UPLOAD_MB} MB limit.` : "Invalid upload request.",
    );
  }

  if (err?.type === "entity.too.large") err = HttpError.payloadTooLarge("Request body too large.");
  if (err?.type === "entity.parse.failed") err = HttpError.badRequest("Malformed JSON body.");

  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message, code: err.code, details: err.details });
  }

  // Unexpected: log full detail server-side, return a generic message.
  logger.error("Unhandled error", { method: req.method, path: req.path, err });
  res.status(500).json({ message: "Something went wrong on our side. Please try again." });
}
