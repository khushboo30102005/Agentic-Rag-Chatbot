import mongoose from "mongoose";
import { HttpError } from "../lib/HttpError.js";

/** Validate and replace req.body / req.query with the parsed schema output. */
export const validate = (schemas) => (req, _res, next) => {
  for (const part of ["body", "query"]) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
      return next(HttpError.badRequest(details[0]?.message ?? "Invalid request.", { details }));
    }
    // Express 5 exposes req.query as a getter, so define the validated value explicitly.
    Object.defineProperty(req, part, { value: result.data, writable: true, configurable: true });
  }
  next();
};

/** Reject malformed ObjectIds before they reach the database. */
export const validateObjectId = (param) => (req, _res, next) => {
  if (!mongoose.isValidObjectId(req.params[param])) return next(HttpError.notFound());
  next();
};
