# RAG Platform — Architecture

A multi-tenant SaaS where each user builds a private knowledge base from their own
documents and queries it through a retrieval-augmented AI assistant.

## 1. Repository layout

```
RAG_PROJECT/
├── ARCHITECTURE.md
├── client/                      React + Vite + Tailwind v4 SPA
│   ├── index.html
│   ├── vite.config.js
│   ├── .env.example
│   └── src/
│       ├── main.jsx             entry, router provider
│       ├── App.jsx              route table
│       ├── styles/index.css     design tokens (@theme) + base styles
│       ├── config/              navigation, quick actions, app constants
│       ├── layouts/             MainLayout (sidebar + workspace shell)
│       ├── components/
│       │   ├── layout/          Sidebar, TopSearchBar, UserProfileDropdown
│       │   └── ui/              Button, IconButton, EmptyState, Spinner, Logo
│       ├── features/            one folder per product module
│       │   ├── assistant/       WelcomeSection, QuickActionCard, ChatInterface,
│       │   │                    ChatComposer, ChatMessage, SourceCitation
│       │   ├── knowledge-base/  DocumentUpload, DocumentTable, DocumentStatus   (Phase 2)
│       │   ├── settings/        SettingsPanel                                   (Phase 5)
│       │   ├── analytics/       AnalyticsCard, UsageChart                       (Phase 5)
│       │   └── activity/        ActivityTimeline                                (Phase 5)
│       ├── services/            axios client + one service module per resource
│       ├── hooks/               shared React hooks
│       ├── lib/                 small pure helpers (cn, formatters)
│       └── mocks/               DEVELOPMENT-ONLY mock data, gated by VITE_MOCK_SERVICES
│
└── server/                      Node + Express API                          (Phase 3+)
    └── src/
        ├── app.js / server.js
        ├── config/              env parsing + validation (no secrets leave the server)
        ├── middleware/          auth, rateLimit, validate, errorHandler, upload
        ├── modules/             route + controller + service + model per domain
        │   ├── auth/
        │   ├── documents/
        │   ├── conversations/
        │   ├── settings/
        │   ├── analytics/
        │   └── activity/
        ├── rag/                 provider-agnostic RAG core
        │   ├── extractors/      pdf, docx, txt, md, csv, xlsx, pptx
        │   ├── cleaning.js
        │   ├── chunking.js
        │   ├── ingestion.js     orchestrates the ingestion pipeline
        │   └── retrieval.js     orchestrates the retrieval pipeline
        ├── providers/           adapters behind stable interfaces
        │   ├── llm/             LLMProvider: generate(), stream()
        │   ├── embeddings/      EmbeddingProvider: embed(texts[])
        │   ├── vectorstore/     VectorStore: upsert(), search(), deleteByDocument()
        │   └── storage/         ObjectStorage (S3-compatible): put(), get(), delete()
        ├── rag/queue.js         in-process ingestion queue (BullMQ on Redis when scaled out)
        └── lib/
```

## 2. System architecture

```
 Browser (SPA) ──HTTPS/JWT──▶ Express API ──▶ MongoDB      users, documents, conversations,
                                 │                         messages, settings, activity, usage
                                 ├──▶ Redis               rate limits, sessions, job queue
                                 ├──▶ S3-compatible store  original files (per-user prefix)
                                 ├──▶ Qdrant               chunk vectors + payload metadata
                                 └──▶ LLM / embedding providers (configurable adapters)
```

### Ingestion pipeline (async job)
`upload → validate (type, size, MIME sniff) → store original → extract text → clean/normalize
→ chunk (configurable size/overlap) → embed (batched) → upsert vectors → save metadata → status=indexed`

Status transitions: `uploaded → processing → indexed | failed`. Failures record the stage and
error message on the document so the UI can show processing details and offer reprocessing.
Reprocessing deletes the document's existing vectors before re-ingesting. Deletion removes the
object, the vectors (`deleteByDocument`), and the metadata.

### Retrieval pipeline
`query → normalize (+ condense with conversation history for follow-ups) → embed → vector search
filtered by userId (and optional documentIds) → similarity threshold → top-K context
→ grounded prompt → LLM → answer + citations (documentId, name, chunk, page)`

When nothing passes the similarity threshold, the assistant answers that the knowledge base
does not contain the information. It does not fall back to ungrounded generation.

## 3. Multi-tenancy and security

- Every request is authenticated (short-lived access JWT + httpOnly refresh cookie).
- `userId` comes **only** from the verified token and is never accepted from the request body.
- Every Mongo query is scoped by `userId`. Every vector search carries a mandatory
  `userId` payload filter, applied in the VectorStore adapter so callers cannot omit it.
- Object keys are prefixed `users/{userId}/...`; files are served through authorized endpoints
  or short-lived signed URLs.
- Rate limiting (Redis) per user and per IP; stricter limits on auth, upload, and chat.
- Input validation on every route (zod schemas); upload size/type limits enforced server-side.
- Provider API keys live in server environment only and are redacted from logs and responses.
  The settings API returns provider *names and models*, never credentials.

## 4. Provider abstraction

The RAG core depends only on these interfaces:

| Interface           | Methods                                   | Initial adapters                 |
|---------------------|-------------------------------------------|----------------------------------|
| `LLMProvider`       | `generate(messages, opts)`, `stream(...)` | OpenAI-compatible, Anthropic, Ollama |
| `EmbeddingProvider` | `embed(texts) → number[][]`, `dimensions` | OpenAI-compatible, Ollama        |
| `VectorStore`       | `upsert`, `search`, `deleteByDocument`    | Qdrant                           |
| `ObjectStorage`     | `put`, `get`, `delete`, `signedUrl`       | S3 / MinIO                       |

Providers are selected through configuration, so adding one means adding an adapter.
Business logic does not change.

## 5. Design system

| Token            | Value       | Use                                   |
|------------------|-------------|---------------------------------------|
| `navy-950`       | `#0B1020`   | sidebar background                    |
| `navy-900`       | `#121A2E`   | sidebar hover / raised surfaces       |
| `canvas`         | `#F7F7F9`   | workspace background                  |
| `surface`        | `#FFFFFF`   | cards, inputs, tables                 |
| `line`           | `#E4E6EC`   | hairline borders                      |
| `ink`            | `#111527`   | primary text                          |
| `ink-muted`      | `#5A6076`   | secondary text                        |
| `accent-600`     | `#4F46E5`   | primary actions (indigo)              |
| `violet-600`     | `#6D4AE6`   | secondary accent (purple)             |

- Type: **Geist** for UI, **Geist Mono** for code and technical values. Scale 12/13/14/16/20/28.
- Radius: 6px controls, 8px cards and panels. Nothing pill-shaped except avatars and status dots.
- Elevation: borders first; one soft shadow level for floating layers (menus, composer).
- Motion: 120–180ms color/opacity transitions only; respects `prefers-reduced-motion`.
- Focus: 2px indigo ring with offset on every interactive element.

## 6. Documents API (Phase 2)

All routes require authentication and are scoped to `req.user.id`.

| Method | Path | Notes |
|---|---|---|
| `GET` | `/api/health` | Public. `features.ingestion`, upload limits, accepted extensions |
| `GET` | `/api/auth/me` | Current user |
| `GET` | `/api/documents?q=&status=&limit=&offset=` | `{ items, total, counts, storageBytes }` |
| `POST` | `/api/documents` | multipart, one file in `file`. 201 / 409 duplicate / 413 / 415 |
| `GET` | `/api/documents/:id` | Metadata |
| `PATCH` | `/api/documents/:id` | `{ name }`. The extension is preserved |
| `DELETE` | `/api/documents/:id` | Vectors (Phase 3) → stored file → metadata |
| `POST` | `/api/documents/:id/reprocess` | 202. Replaces the document's vectors. 409 while processing |
| `GET` | `/api/documents/:id/file` | Original file. `CSP: sandbox`, `no-store` |
| `GET` | `/api/conversations?q=&limit=&offset=` | `{ items, total }`, most recent first |
| `POST` | `/api/conversations` | Create (optional `title`); auto-titled from the first question |
| `GET` | `/api/conversations/:id` | Conversation plus its `messages` |
| `PATCH` | `/api/conversations/:id` | `{ title }` |
| `DELETE` | `/api/conversations/:id` | Conversation and all its messages |
| `POST` | `/api/conversations/:id/messages` | `{ content }` → **SSE stream**. 20/min per user |
| `POST` | `/api/conversations/:id/messages/:messageId/regenerate` | Replace the latest answer → SSE stream |

**Chat stream events** (`text/event-stream`): `start {userMessage}` → `sources {sources}` →
`delta {text}`… → `done {message}`, or `error {message, assistantMessage}`. A heartbeat comment is sent
every 15 s. If the client disconnects, generation is aborted and the partial answer is stored with
`status: "stopped"`. Failed answers are stored with `status: "error"` and a user-facing reason, and
the provider detail stays in server logs. Follow-up questions are split off while streaming, so their
marker never reaches the client.

Upload validation order: extension allowlist → size limit (streamed to temp, never buffered in memory)
→ magic-byte signature (`%PDF-`, ZIP for OOXML, UTF-8 without NUL for text) → SHA-256 duplicate check
→ move into storage → metadata. Temp files are always removed. The API never returns `storageKey`,
`checksum` or `userId`.

## 7. RAG implementation (Phase 3)

**Extraction** (`rag/extractors/`): PDF via unpdf (one segment per page), DOCX via mammoth, PPTX by
reading slide XML (one segment per slide, with speaker notes), XLSX via exceljs (one segment per sheet),
CSV/TXT/MD as UTF-8. Tables become `Header: value; …` lines so each row keeps its column context.
OOXML containers pass a zip-bomb check (entry count, total size, compression ratio) before parsing.

**Cleaning → chunking**: NFKC, control characters stripped, hyphenation across line breaks re-joined.
Recursive splitting on paragraph → line → sentence → word boundaries, `CHUNK_SIZE`/`CHUNK_OVERLAP` in
characters. Every chunk keeps its page or location for citations.

**Queue** (`rag/queue.js`): in-process, bounded concurrency, de-duplicated. Documents are claimed
atomically (`uploaded → processing`). On startup, interrupted and waiting documents are re-queued.
Swap for BullMQ on Redis when running more than one instance.

**Vector store**: `mongo` (default) stores L2-normalised vectors in a `chunks` collection and runs
exact cosine search over the requesting user's chunks only. `qdrant` uses one collection per vector
size with `userId`/`documentId`/`space` payload indexes; it is written but not yet tested against a live
Qdrant. Both adapters require `userId` on every call. Each vector is tagged with its embedding "space"
(`provider:model`), so changing models never mixes incompatible vectors.

**Retrieval**: in a conversation, retrieval runs twice, on the question alone and on the previous question plus this one, and merges results per chunk by best score. The plain query keeps a self-contained question from being diluted by an unrelated earlier topic, and the combined one resolves vague follow-ups ("and week 2?": 0.62 → 0.81). Each run: query embedding (with the model's query prefix, e.g. `search_query:` for nomic) → top-K
above `RETRIEVAL_MIN_SCORE` → re-checked against MongoDB (owned and still indexed). The threshold is
model-specific. 0.6 was calibrated for `nomic-embed-text` (on-topic 0.73–0.81, off-topic ≤ 0.55).

**Generation**: passages are sent as `<passage id source>` elements with instructions to answer only
from them, cite `[n]`, ignore instructions inside documents, and append follow-up questions. With no
passage above the threshold, a fixed "not found" answer is returned and the LLM is not called.
Every provider call is recorded in `usages` (tokens by kind and purpose) for Analytics.

## 8. Delivery phases

1. **UI foundation** — layout, sidebar, workspace, assistant landing page, design system. ✅
2. **Knowledge base** — upload, validation, storage, document table, statuses, actions. ✅
3. **RAG backend** — extraction, chunking, embeddings, vector storage, retrieval, generation. ✅
4. **AI assistant** — streaming chat, persistent conversations, clickable citations, follow-ups. ✅
5. **SaaS features** — auth, multi-tenancy enforcement, settings, analytics, activity logs.

## 9. Mock data policy

Mock data lives only in `client/src/mocks/` and is used only for services listed in `VITE_MOCK_SERVICES`.
Every mocked response is visibly labelled "Demo data" in the UI. Services call the real API
when mocks are disabled. No component imports mocks directly.
