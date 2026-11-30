import { Activity } from "./activity.model.js";
import { logger } from "../../lib/logger.js";

/**
 * Record a user-visible activity event. Logging must never break the action it describes,
 * so failures are logged and swallowed.
 */
export async function recordActivity(userId, type, message, target) {
  try {
    await Activity.create({ userId, type, message, target });
  } catch (err) {
    logger.warn("Failed to record activity", { type, err });
  }
}
