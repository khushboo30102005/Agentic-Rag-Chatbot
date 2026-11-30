/**
 * Minimal structured logger. Keys that look like secrets are redacted so credentials never
 * reach the logs, even if an object containing them is logged by mistake.
 */
const SECRET_KEY = /(key|secret|token|password|authorization|cookie)/i;

function redact(value, depth = 0) {
  if (depth > 4 || value === null || typeof value !== "object") return value;
  if (value instanceof Error) return { name: value.name, message: value.message, stack: value.stack };
  const out = Array.isArray(value) ? [] : {};
  for (const [k, v] of Object.entries(value)) {
    out[k] = SECRET_KEY.test(k) ? "[redacted]" : redact(v, depth + 1);
  }
  return out;
}

function write(level, msg, meta) {
  const line = { level, time: new Date().toISOString(), msg, ...(meta ? redact(meta) : {}) };
  (level === "error" ? console.error : console.log)(JSON.stringify(line));
}

export const logger = {
  info: (msg, meta) => write("info", msg, meta),
  warn: (msg, meta) => write("warn", msg, meta),
  error: (msg, meta) => write("error", msg, meta),
};
