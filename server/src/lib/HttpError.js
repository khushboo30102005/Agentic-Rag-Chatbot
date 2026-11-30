/** An error whose message is safe to return to the client. */
export class HttpError extends Error {
  constructor(status, message, { code, details } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static badRequest(message, opts) {
    return new HttpError(400, message, opts);
  }
  static unauthorized(message = "Authentication required.") {
    return new HttpError(401, message);
  }
  static notFound(message = "Not found.") {
    return new HttpError(404, message);
  }
  static conflict(message, opts) {
    return new HttpError(409, message, opts);
  }
  static payloadTooLarge(message) {
    return new HttpError(413, message);
  }
  static unsupported(message) {
    return new HttpError(415, message);
  }
}
