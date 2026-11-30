import { env } from "../config/env.js";
import { HttpError } from "../lib/HttpError.js";

/**
 * Resolves the authenticated user onto `req.user`.
 *
 * AUTH_MODE=dev: a fixed local identity, so every code path is already user-scoped while
 * real authentication is built (Phase 5). config/env.js refuses to start in production
 * with this mode.
 *
 * AUTH_MODE=jwt: added in Phase 5. Until then it rejects every request.
 *
 * Route handlers must read the user id ONLY from req.user, never from params or body.
 */
const DEV_USER = Object.freeze({
  id: "000000000000000000000001",
  name: "Alex Morgan",
  email: "alex@example.com",
  role: "Workspace Owner",
});

export function requireAuth(req, _res, next) {
  if (env.AUTH_MODE === "dev") {
    req.user = DEV_USER;
    return next();
  }
  return next(HttpError.unauthorized());
}
