/**
 * Normalise extracted text for chunking and embedding while keeping paragraph structure.
 */
export function cleanText(input) {
  return (
    input
      .normalize("NFKC")
      .replace(/\r\n?/g, "\n")
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f​-‍﻿]/g, "")
      // Re-join words hyphenated across line breaks: "retriev-\nal" → "retrieval"
      .replace(/(\p{L})-\n(\p{Ll})/gu, "$1$2")
      .replace(/[ \t ]+/g, " ")
      .split("\n")
      .map((l) => l.trim())
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
}
