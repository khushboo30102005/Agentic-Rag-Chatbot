import { rateLimit, ipKeyGenerator } from "express-rate-limit";

// In-memory store for now. Swap for a Redis store when running more than one instance.
// ipKeyGenerator groups IPv6 addresses by subnet so one client can't rotate addresses.
const keyByUser = (req) => (req.user?.id ? `user:${req.user.id}` : ipKeyGenerator(req.ip));

const base = {
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many requests. Please slow down and try again shortly." },
};

export const apiLimiter = rateLimit({ ...base, windowMs: 60_000, limit: 300 });

export const uploadLimiter = rateLimit({
  ...base,
  windowMs: 15 * 60_000,
  limit: 100,
  keyGenerator: keyByUser,
  message: { message: "Upload limit reached. Please wait a few minutes before uploading more files." },
});
