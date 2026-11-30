/**
 * Recursive character chunking: prefer paragraph breaks, then lines, sentences, then words, and
 * hard-split only as a last resort. Consecutive chunks share `overlap` characters of context,
 * cut at a word boundary.
 *
 * Sizes are in characters, roughly 4 characters per token for English text.
 */
const SEPARATORS = ["\n\n", "\n", ". ", "? ", "! ", "; ", ", ", " "];

function splitRecursive(text, size, separators) {
  if (text.length <= size) return [text];
  const sepIndex = separators.findIndex((s) => text.includes(s));
  if (sepIndex === -1) {
    const out = [];
    for (let i = 0; i < text.length; i += size) out.push(text.slice(i, i + size));
    return out;
  }
  const sep = separators[sepIndex];
  const rest = separators.slice(sepIndex + 1);
  const parts = text.split(sep);
  const out = [];
  parts.forEach((part, i) => {
    const piece = i < parts.length - 1 ? part + sep : part; // keep the separator with its piece
    if (!piece) return;
    if (piece.length <= size) out.push(piece);
    else out.push(...splitRecursive(piece, size, rest));
  });
  return out;
}

function overlapTail(text, overlap) {
  if (overlap <= 0 || text.length <= overlap) return overlap > 0 ? text : "";
  const tail = text.slice(-overlap);
  const space = tail.search(/\s/);
  return space === -1 ? tail : tail.slice(space + 1);
}

export function chunkText(text, { size, overlap }) {
  const pieces = splitRecursive(text, size, SEPARATORS);
  const chunks = [];
  let current = "";
  for (const piece of pieces) {
    if (current && current.length + piece.length > size) {
      chunks.push(current.trim());
      const carry = overlapTail(current, overlap);
      current = carry.length + piece.length <= size ? carry + piece : piece;
    } else {
      current += piece;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.filter((c) => /\S/.test(c));
}

/**
 * Chunk extracted segments, keeping each chunk's page/location.
 * Returns [{ chunkIndex, text, page, location }].
 */
export function chunkSegments(segments, opts) {
  const out = [];
  for (const seg of segments) {
    for (const text of chunkText(seg.text, opts)) {
      out.push({ chunkIndex: out.length, text, page: seg.page ?? null, location: seg.location ?? null });
    }
  }
  return out;
}
