import { strFromU8 } from "fflate";
import { assertSafeZip, readZipEntries } from "./zipGuard.js";
import { IngestionError } from "../errors.js";

const SLIDE = /^ppt\/slides\/slide(\d+)\.xml$/;
const NOTES = /^ppt\/notesSlides\/notesSlide(\d+)\.xml$/;

const decodeXml = (s) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&");

/** Text of each <a:p> paragraph (its <a:t> runs joined), one paragraph per line. */
function paragraphs(xml) {
  const out = [];
  for (const [, body] of xml.matchAll(/<a:p\b[^>]*>([\s\S]*?)<\/a:p>/g)) {
    const line = [...body.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map((m) => decodeXml(m[1])).join("");
    if (line.trim()) out.push(line);
  }
  return out.join("\n");
}

/** One segment per slide (page = slide number). Speaker notes are appended to their slide. */
export async function extractPptx(buffer) {
  assertSafeZip(buffer);
  let files;
  try {
    files = readZipEntries(buffer, (name) => SLIDE.test(name) || NOTES.test(name));
  } catch (cause) {
    throw new IngestionError("extract", "The presentation could not be read. It may be damaged.", { cause });
  }
  const slides = Object.keys(files)
    .filter((n) => SLIDE.test(n))
    .map((n) => Number(n.match(SLIDE)[1]))
    .sort((a, b) => a - b);

  return slides.map((num) => {
    const body = paragraphs(strFromU8(files[`ppt/slides/slide${num}.xml`]));
    const notesFile = files[`ppt/notesSlides/notesSlide${num}.xml`];
    const notes = notesFile ? paragraphs(strFromU8(notesFile)) : "";
    return { text: notes ? `${body}\n\nSpeaker notes:\n${notes}` : body, page: num, location: `Slide ${num}` };
  });
}
