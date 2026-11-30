import { useCallback, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { History, MessageSquareOff, SquarePen } from "lucide-react";
import { WelcomeSection } from "./components/WelcomeSection";
import { QuickActionCard } from "./components/QuickActionCard";
import { ChatInterface } from "./components/ChatInterface";
import { ChatComposer } from "./components/ChatComposer";
import { ConversationList } from "./components/ConversationList";
import { useConversations } from "./hooks/useConversations";
import { useConversationChat } from "./hooks/useConversationChat";
import { DocumentDrawer } from "../knowledge-base/components/DocumentDrawer";
import { quickActions } from "../../config/quickActions";
import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/Dialog";
import { Spinner } from "../../components/ui/Spinner";
import { EmptyState } from "../../components/ui/EmptyState";
import { useToast } from "../../components/ui/Toast";
import { useCapabilities } from "../../hooks/useCapabilities";
import { uploadDocument, getDocument } from "../../services/documentService";

export default function AssistantPage() {
  const { conversationId = null } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const caps = useCapabilities();

  const conversations = useConversations();
  const { reload: reloadConversations } = conversations;
  const chat = useConversationChat(conversationId, {
    // A new conversation got its id: reflect it in the URL without reloading the messages.
    onCreated: (c) => navigate(`/assistant/${c.id}`, { replace: true }),
    // The server titles a new conversation when it stores the question, so refresh the list then
    // (the conversation appears immediately) and again once the answer settles.
    onStarted: reloadConversations,
    onSettled: reloadConversations,
  });

  const [draft, setDraft] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [preview, setPreview] = useState(null); // { document, tab }
  const composerRef = useRef(null);

  const active = conversations.items.find((c) => c.id === conversationId);
  const hasMessages = chat.messages.length > 0;

  const prefill = (prompt) => {
    setDraft(prompt);
    requestAnimationFrame(() => composerRef.current?.focus()); // caret lands after the commit
  };

  const submit = () => {
    chat.send(draft);
    // Attached files go into the knowledge base. They're searchable once indexed (usually seconds),
    // so they inform later questions, not necessarily the one sent with them.
    for (const file of attachments) {
      uploadDocument(file)
        .then(() => toast.success(`Added ${file.name} to your knowledge base. It will be searchable once indexed.`))
        .catch((err) => toast.error(`${file.name}: ${err.message ?? "Upload failed."}`));
    }
    setDraft("");
    setAttachments([]);
  };

  const startNew = useCallback(() => {
    setHistoryOpen(false);
    setDraft("");
    setAttachments([]);
    navigate("/assistant");
    requestAnimationFrame(() => composerRef.current?.focus());
  }, [navigate]);

  const confirmDelete = async () => {
    const target = deleting;
    try {
      await conversations.remove(target.id);
      setDeleting(null);
      toast.success("Conversation deleted");
      if (target.id === conversationId) navigate("/assistant", { replace: true });
    } catch (err) {
      toast.error(err.message ?? "Could not delete the conversation.");
    }
  };

  const rename = async (c, title) => {
    try {
      await conversations.rename(c.id, title);
    } catch (err) {
      toast.error(err.message ?? "Could not rename the conversation.");
    }
  };

  const openSource = async (source) => {
    try {
      setPreview({ document: await getDocument(source.documentId), tab: "preview" });
    } catch (err) {
      toast.error(err.status === 404 ? "This document has been deleted from your knowledge base." : err.message);
    }
  };

  const list = (
    <ConversationList
      conversations={conversations.items}
      loading={conversations.loading}
      error={conversations.error}
      activeId={conversationId}
      onNew={startNew}
      onRename={rename}
      onDelete={setDeleting}
      onNavigate={() => setHistoryOpen(false)}
    />
  );

  return (
    <div className="flex flex-1">
      {/* Desktop history column */}
      <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-64 shrink-0 border-r border-line bg-canvas xl:block">
        {list}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="mx-auto w-full max-w-4xl flex-1 px-4 pt-6 sm:px-8">
          {/* Toolbar */}
          <div className="mb-6 flex min-h-9 items-center justify-between gap-3">
            <h1 className="min-w-0 truncate text-sm font-semibold text-ink">
              {conversationId ? (active?.title ?? "") : hasMessages ? "New conversation" : ""}
            </h1>
            <div className="flex shrink-0 items-center gap-1">
              <Button size="sm" variant="ghost" onClick={() => setHistoryOpen(true)} className="xl:hidden">
                <History className="size-3.5" strokeWidth={1.75} />
                History
              </Button>
              {(conversationId || hasMessages) && (
                <Button size="sm" variant="ghost" onClick={startNew}>
                  <SquarePen className="size-3.5" strokeWidth={1.75} />
                  New conversation
                </Button>
              )}
            </div>
          </div>

          {chat.status === "loading" ? (
            <div className="flex justify-center py-24 text-ink-faint">
              <Spinner />
            </div>
          ) : chat.status === "notFound" ? (
            <EmptyState icon={MessageSquareOff} title="Conversation not found" description="It may have been deleted.">
              <Link to="/assistant" className="text-sm font-medium text-accent-700 hover:underline">
                Start a new conversation
              </Link>
            </EmptyState>
          ) : chat.status === "error" ? (
            <EmptyState icon={MessageSquareOff} title="Couldn't load this conversation" description={chat.loadError}>
              <Button size="sm" onClick={chat.reload}>
                Try again
              </Button>
            </EmptyState>
          ) : hasMessages ? (
            <div className="mx-auto max-w-3xl pb-8">
              <ChatInterface
                messages={chat.messages}
                onFollowUp={(q) => chat.send(q)}
                onRegenerate={chat.regenerate}
                onOpenSource={openSource}
              />
            </div>
          ) : (
            <div className="pb-10">
              <WelcomeSection />
              <section aria-labelledby="quick-actions" className="mt-10">
                <h2 id="quick-actions" className="mb-3 text-2xs font-medium uppercase tracking-[0.08em] text-ink-faint">
                  Quick actions
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {quickActions.map((a) => (
                    <QuickActionCard
                      key={a.id}
                      icon={a.icon}
                      title={a.title}
                      description={a.description}
                      onSelect={() => prefill(a.prompt)}
                    />
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>

        <div className="pointer-events-none sticky bottom-0 z-10 bg-gradient-to-t from-canvas from-70% to-transparent px-4 pb-4 pt-6 sm:px-8 sm:pb-6">
          <div className="pointer-events-auto mx-auto max-w-3xl">
            <ChatComposer
              ref={composerRef}
              value={draft}
              onChange={setDraft}
              onSubmit={submit}
              onStop={chat.stop}
              busy={chat.busy}
              attachments={attachments}
              onAttachmentsChange={setAttachments}
            />
            <p className="mt-2 text-center text-2xs text-ink-faint">
              Answers are generated only from your knowledge base. Check the cited sources for important decisions.
            </p>
          </div>
        </div>
      </div>

      {/* Mobile / tablet history */}
      <Dialog open={historyOpen} onClose={() => setHistoryOpen(false)} variant="drawer" title="History" className="[&>div:nth-child(2)]:p-0">
        <div className="h-[calc(100dvh-4.5rem)]">{list}</div>
      </Dialog>

      <Dialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete conversation?"
        footer={
          <>
            <Button onClick={() => setDeleting(null)} autoFocus>
              Cancel
            </Button>
            <Button onClick={confirmDelete} className="border-transparent bg-danger-600 text-white hover:bg-danger-600/90">
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-ink-muted">
          <span className="font-medium text-ink">{deleting?.title}</span> and all of its messages will be permanently
          deleted.
        </p>
      </Dialog>

      <DocumentDrawer
        document={preview?.document ?? null}
        tab={preview?.tab ?? "preview"}
        onTabChange={(tab) => setPreview((p) => ({ ...p, tab }))}
        onClose={() => setPreview(null)}
        ingestionAvailable={Boolean(caps?.features?.ingestion)}
      />
    </div>
  );
}
