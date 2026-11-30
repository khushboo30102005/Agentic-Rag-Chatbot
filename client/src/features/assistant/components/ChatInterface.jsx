import { useEffect, useRef } from "react";
import { ChatMessage } from "./ChatMessage";

/**
 * The message list. Auto-scrolls while an answer streams, but only if the reader is already near
 * the bottom, so scrolling up to read isn't interrupted.
 */
export function ChatInterface({ messages, onFollowUp, onRegenerate, onOpenSource }) {
  const endRef = useRef(null);
  const last = messages[messages.length - 1];

  useEffect(() => {
    const el = endRef.current;
    if (!el) return;
    const distance = el.getBoundingClientRect().top - window.innerHeight;
    if (distance < 320) el.scrollIntoView({ behavior: last?.status === "streaming" ? "auto" : "smooth", block: "end" });
  }, [messages.length, last?.status, last?.content]);

  // Jump to the bottom when a conversation first loads.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, []);

  return (
    <div role="log" aria-label="Conversation" className="space-y-8">
      {messages.map((m, i) => (
        <ChatMessage
          key={m.id}
          message={m}
          isLast={i === messages.length - 1}
          onFollowUp={onFollowUp}
          onRegenerate={onRegenerate}
          onOpenSource={onOpenSource}
        />
      ))}
      {/* scroll-margin keeps the newest content clear of the sticky composer */}
      <div ref={endRef} className="scroll-mb-44" />
    </div>
  );
}
