# RAG Platform

A multi-tenant SaaS for building private, AI-searchable knowledge bases from your own documents.
See [ARCHITECTURE.md](ARCHITECTURE.md) for the system design, folder structure, security model and design system.

## Status

| Phase | Scope | State |
|---|---|---|
| 1 | UI foundation: layout, sidebar, workspace, assistant landing page, design system | **Done** |
| 2 | Knowledge base: upload, validation, storage, document table, statuses, actions | **Done** |
| 3 | RAG backend: extraction, chunking, embeddings, vector search, retrieval, grounded answers | **Done** |
| 4 | AI assistant: streaming, persistent conversations, clickable citations | **Done** |
| 5 | Auth, multi-tenancy, settings, analytics, activity logs | Next |

## Prerequisites

- Node.js 22+
- MongoDB running locally (or any MongoDB URI)
- [Ollama](https://ollama.com) for local AI, with the default models pulled:
  ```bash
  ollama pull nomic-embed-text   # embeddings
  ollama pull qwen2.5:3b         # answers (needs ~2.5 GB of free RAM)
  ```
  To use hosted models instead, set `EMBEDDING_PROVIDER` / `LLM_PROVIDER` in `server/.env`
  (see `server/.env.example`).

## Run the API

```bash
cd server
npm install
cp .env.example .env
# Set MONGODB_URI. If your MongoDB requires authentication, include the credentials:
#   MONGODB_URI=mongodb://USER:PASSWORD@127.0.0.1:27017/rag_platform?authSource=admin
npm run dev                  # http://localhost:4000/api/health
```

Uploaded files are stored under `server/storage/` (git-ignored).

## Run the client

```bash
cd client
npm install
cp .env.example .env.local
npm run dev                  # http://localhost:5173 (proxies /api to :4000)
```

To point the dev client at another API instance, set `API_PROXY_TARGET` (e.g. `http://localhost:4100`).

`VITE_MOCK_SERVICES` decides which services use clearly-labelled demo data instead of the API:

| Value | Use |
|---|---|
| _(empty, default)_ | Everything uses the real API |
| `all` | Fully offline UI. Documents run through a simulated processing lifecycle (a file named `*fail*` fails) |

## What is real today

- **Ingestion.** Uploads are validated (extension, size, file signature, duplicates), stored per user, then
  processed in the background: extract → clean → chunk → embed → index. Statuses move
  Uploaded → Processing → Indexed or Failed. Failures show the stage and a plain-language reason,
  for example that scanned PDFs need OCR, which isn't supported yet.
- **Assistant.** Questions are matched only against the asking user's indexed chunks. Answers are written
  from those passages, with sources (document plus page, slide or sheet) and follow-up questions.
  When nothing relevant is found, the assistant says so without calling the model.
- **Configurable providers.** Ollama by default, any OpenAI-compatible API, or Anthropic for answers.
  Vectors are stored in MongoDB by default. A Qdrant adapter is included but hasn't been tested against a
  running Qdrant yet.
- **Conversations.** Answers stream in as they're generated and can be stopped. Conversations are saved,
  auto-titled, and can be renamed and deleted. Follow-ups use the conversation's history. `[n]` citation
  markers jump to their source, and a source opens the document preview. A failed or stopped answer can be regenerated.
- Token usage and activity events are recorded for the Analytics and Activity pages (Phase 5).
- **Not yet:** real login, and the Settings, Analytics and Activity pages. Authentication is a fixed
  development identity (`AUTH_MODE=dev`), and every query is already scoped by user. The server refuses
  to start in production with this mode.

### Changing the embedding model

Vectors from different models can't be compared, so each document records which model indexed it.
After changing `EMBEDDING_MODEL`, reprocess your documents and re-check `RETRIEVAL_MIN_SCORE`. The right
threshold differs between models (0.6 is calibrated for `nomic-embed-text`).
