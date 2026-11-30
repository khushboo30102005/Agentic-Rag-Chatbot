import { useRef, useState } from "react";
import { AlertCircle, Check, Copy, CornerDownRight, RotateCcw, Square } from "lucide-react";
import { LogoMark } from "../../../components/ui/Logo";
import { TypingDots } from "../../../components/ui/Spinner";
import { MarkdownContent } from "../../../components/markdown/MarkdownContent";
import { SourceCitation } from "./SourceCitation";
import { useCopy } from "../../../hooks/useCopy";

/**
 * message: { id, role, content, status: "pending" | "streaming" | "complete" | "stopped" | "error",
 *            sources?, followUps?, error?, isDemo? }
 */
export function ChatMessage({ message, isLast, onFollowUp, onRegenerate, onOpenSource }) {
  if (message.role === "user") return <UserMessage message={message} />;
  return (
    <AssistantMessage
      message={message}
      isLast={isLast}
      onFollowUp={onFollowUp}
      onRegenerate={onRegenerate}
      onOpenSource={onOpenSource}
    />
  );
}

function UserMessage({ message }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] whitespace-pre-wrap rounded-lg rounded-br-sm bg-navy-950 px-4 py-2.5 text-[0.9375rem] leading-6 text-white sm:max-w-[75%]">
        {message.content}
      </div>
    </div>
  );
}

function AssistantMessage({ message, isLast, onFollowUp, onRegenerate, onOpenSource }) {
  const { copied, copy } = useCopy();
  const [highlight, setHighlight] = useState(null);
  const sourceRefs = useRef([]);
  const timer = useRef();

  const { status, content = "", sources = [], followUps = [] } = message;
  const live = status === "pending" || status === "streaming";
  const canRegenerate = isLast && !live && !String(message.id).startsWith("tmp-");

  const showSource = (n) => {
    sourceRefs.current[n - 1]?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    setHighlight(n);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setHighlight(null), 1600);
  };

  return (
    <div className="flex gap-3">
      <LogoMark className="mt-0.5 size-7 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex h-5 items-center gap-2">
          <span className="text-xs font-semibold text-ink">Assistant</span>
          {message.isDemo && (
            <span className="rounded border border-warning-600/20 bg-warning-50 px-1.5 py-px text-2xs font-medium text-warning-600">
              Demo response
            </span>
          )}
        </div>

        {status === "pending" && (
          <div className="flex h-7 items-center gap-2.5 text-[0.8125rem] text-ink-muted" aria-live="polite">
            <TypingDots />
            {sources.length > 0
              ? `Reading ${sources.length} source${sources.length === 1 ? "" : "s"}…`
              : "Searching your knowledge base…"}
          </div>
        )}

        {content && (
          <div className={status === "streaming" ? "streaming-caret" : undefined}>
            <MarkdownContent citationCount={live ? 0 : sources.length} onCitation={showSource}>
              {content}
            </MarkdownContent>
          </div>
        )}

        {status === "stopped" && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-ink-faint">
            <Square className="size-3 fill-current" />
            {content ? "Stopped" : "Stopped before an answer was generated."}
          </p>
        )}

        {status === "error" && (
          <div className="mt-2 flex items-start gap-3 rounded-lg border border-danger-600/20 bg-danger-50 p-3 text-sm text-danger-600" role="alert">
            <AlertCircle className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
            <p className="flex-1">{message.error || "The response could not be generated."}</p>
          </div>
        )}

        {!live && sources.length > 0 && status !== "error" && (
          <div className="mt-5">
            <p className="mb-2 text-2xs font-medium uppercase tracking-[0.08em] text-ink-faint">Sources</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {sources.map((s, i) => (
                <SourceCitation
                  key={`${s.documentId}-${i}`}
                  ref={(el) => (sourceRefs.current[i] = el)}
                  index={s.index ?? i + 1}
                  source={s}
                  highlighted={highlight === i + 1}
                  onOpen={onOpenSource}
                />
              ))}
            </ul>
          </div>
        )}

        {status === "complete" && followUps.length > 0 && (
          <div className="mt-5">
            <p className="mb-2 text-2xs font-medium uppercase tracking-[0.08em] text-ink-faint">Follow-up questions</p>
            <ul className="flex flex-col items-start gap-1">
              {followUps.map((q) => (
                <li key={q}>
                  <button
                    type="button"
                    onClick={() => onFollowUp?.(q)}
                    className="inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-[0.8125rem] text-ink-muted transition-colors hover:bg-accent-50 hover:text-accent-700"
                  >
                    <CornerDownRight className="size-3.5 shrink-0" strokeWidth={1.75} />
                    {q}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {!live && (
          <div className="mt-3 flex items-center gap-1">
            {content && status !== "error" && (
              <ActionButton onClick={() => copy(content)} icon={copied ? Check : Copy}>
                {copied ? "Copied" : "Copy"}
              </ActionButton>
            )}
            {canRegenerate && (
              <ActionButton onClick={() => onRegenerate?.(message.id)} icon={RotateCcw}>
                {status === "complete" ? "Regenerate" : "Try again"}
              </ActionButton>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ActionButton({ icon: Icon, children, ...props }) {
  return (
    <button
      type="button"
      className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs text-ink-faint transition-colors hover:bg-subtle hover:text-ink"
      {...props}
    >
      <Icon className="size-3.5" strokeWidth={1.75} />
      {children}
    </button>
  );
}
