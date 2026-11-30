/**
 * A pipeline failure with a message that is safe and useful to show the document owner.
 * Technical detail goes in `cause` and the server log, never in `userMessage`.
 */
export class IngestionError extends Error {
  constructor(stage, userMessage, { cause, retryable = false } = {}) {
    super(userMessage, { cause });
    this.name = "IngestionError";
    this.stage = stage;
    this.userMessage = userMessage;
    this.retryable = retryable;
  }
}
