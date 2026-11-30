import { RetrievalGraphic } from "./RetrievalGraphic";

export function WelcomeSection() {
  return (
    <section className="relative overflow-hidden rounded-lg border border-line bg-surface shadow-card">
      {/* Fine grid texture, faded toward the text side */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-60 [mask-image:linear-gradient(to_left,black,transparent_70%)]"
        style={{
          backgroundImage:
            "linear-gradient(var(--color-line) 1px, transparent 1px), linear-gradient(90deg, var(--color-line) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      />
      <div className="relative flex flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
        <div className="max-w-lg">
          <p className="mb-3 inline-flex items-center gap-2 text-2xs font-medium uppercase tracking-[0.08em] text-accent-600">
            <span className="size-1.5 rounded-full bg-accent-500" aria-hidden="true" />
            Retrieval-augmented assistant
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[1.75rem] sm:leading-tight">
            Welcome to Your RAG Assistant
          </h1>
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-muted">
            Ask anything from your knowledge base and get accurate, context-aware answers powered by your
            documents.
          </p>
        </div>
        <RetrievalGraphic className="hidden w-64 shrink-0 md:block lg:w-72" />
      </div>
    </section>
  );
}
