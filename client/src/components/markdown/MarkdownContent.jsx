import { createContext, useCallback, useContext, useMemo, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";
import { useCopy } from "../../hooks/useCopy";

/**
 * Turn "[n]" citation markers into internal links (#cite-n), but only outside code and only for
 * numbers that match a real source.
 */
function linkCitations(markdown, count) {
  if (!count) return markdown;
  return markdown
    .split(/(```[\s\S]*?```|`[^`\n]*`)/g)
    .map((part, i) =>
      i % 2
        ? part
        : part
            // Small models sometimes bracket the cited sentence itself: "[Text.][1]" → "Text. [1]"
            .replace(/\[([^[\]\n]{8,})\](?=\[\d{1,2}\])/g, "$1 ")
            .replace(/\[(\d{1,2})\](?![(:])/g, (m, n) => (+n >= 1 && +n <= count ? `[${n}](#cite-${n})` : m)),
    )
    .join("");
}

/**
 * Renders assistant Markdown. Raw HTML is not rendered (react-markdown escapes it by default),
 * which keeps model output from injecting markup.
 *
 * citationCount / onCitation: render [n] markers as buttons that call onCitation(n).
 */
const REMARK_PLUGINS = [remarkGfm];
const CitationContext = createContext(null);

function Pre({ children }) {
  return <>{children}</>;
}

function Anchor({ href, children }) {
  const onCitation = useContext(CitationContext);
  const cite = /^#cite-(\d+)$/.exec(href ?? "");
  if (cite) {
    return (
      <button
        type="button"
        onClick={() => onCitation?.(Number(cite[1]))}
        aria-label={`Show source ${cite[1]}`}
        className="mx-px inline-flex h-[1.15rem] min-w-[1.15rem] -translate-y-px items-center justify-center rounded bg-accent-50 px-1 align-middle font-mono text-[0.6875rem] font-medium text-accent-700 no-underline transition-colors hover:bg-accent-600 hover:text-white"
      >
        {cite[1]}
      </button>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

// Module-level renderers keep stable identities. Inline ones would be new component types on every
// render, so React would remount the rendered nodes, losing focus and detaching clicked elements.
// The citation handler arrives through context for the same reason.
const COMPONENTS = { pre: Pre, code: CodeRenderer, a: Anchor };

export function MarkdownContent({ children, citationCount = 0, onCitation }) {
  const handlerRef = useRef(onCitation);
  handlerRef.current = onCitation;
  const stableHandler = useCallback((n) => handlerRef.current?.(n), []);
  const markdown = useMemo(() => linkCitations(children ?? "", citationCount), [children, citationCount]);

  return (
    <div className="prose-answer">
      <CitationContext.Provider value={stableHandler}>
        <ReactMarkdown remarkPlugins={REMARK_PLUGINS} components={COMPONENTS}>
          {markdown}
        </ReactMarkdown>
      </CitationContext.Provider>
    </div>
  );
}

function CodeRenderer({ className, children, node, ...props }) {
  const match = /language-(\w+)/.exec(className || "");
  const text = String(children).replace(/\n$/, "");
  const isBlock = match || text.includes("\n");
  if (!isBlock) {
    return (
      <code className={className} {...props}>
        {children}
      </code>
    );
  }
  return <CodeBlock language={match?.[1]} code={text} />;
}

function CodeBlock({ language, code }) {
  const { copied, copy } = useCopy();
  return (
    <div className="overflow-hidden rounded-lg border border-navy-800 bg-navy-950">
      <div className="flex h-9 items-center justify-between border-b border-navy-800 px-3">
        <span className="font-mono text-2xs uppercase tracking-wide text-navy-400">{language || "code"}</span>
        <button
          type="button"
          onClick={() => copy(code)}
          className="inline-flex items-center gap-1.5 rounded px-1.5 py-1 text-2xs text-navy-400 transition-colors hover:bg-navy-800 hover:text-white"
        >
          {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="scroll-quiet-dark overflow-x-auto p-4 font-mono text-[0.8125rem] leading-6 text-navy-300">
        <code>{code}</code>
      </pre>
    </div>
  );
}
