# AGENTS.md

## What this is

Knowledge base app — ingest docs, analyze, classify, find relations, surface insights. Vue 3 frontend + Node.js backend.

## Critical rules

- **Update `instructions/` after every change** to behavior, architecture, UI, or workflows. This is the durable spec for agents.
- **Read relevant `instructions/` files** before modifying behavior, architecture, UI/UX, or agent expectations.
- `instructions/04-agent-instructions.md` contains API keys — do NOT commit them.

## Dev servers

- Backend: `:5471`
- Frontend: `:5472`

## Tech & conventions

- **Frontend:** Vue 3 — Composition API, `<script setup>` SFCs only. Vite, Pinia, Vue Router.
- **Backend:** Node.js, Express. ESM (`"type": "module"`).
- **Database:** SQLite via `better-sqlite3`, FTS5 for search. Single file at `data/knowledge.db`.
- **Embeddings:** Local via `@huggingface/transformers` (all-MiniLM-L6-v2, 384-dim). Stored in `chunks.embedding` BLOB. Hybrid search (FTS5 + cosine similarity).
- **LLM:** Groq SDK (primary, lazy-initialized), Cerebras SDK (fallback).
- **Graph:** `graphology` in-memory, `sigma` WebGL renderer (frontend).
- **Architecture:** MVVM, simplicity mandate — do not over-engineer.
- **Indentation:** Tabs.
- **Naming:** `kebab-case` files/folders/URLs, `UPPER_CASE` constants/env vars, `camelCase` variables/functions.
- **Single Responsibility:** Keep files small, modular, decoupled.

## Required scripts

`package.json` must maintain these scripts (or shell equivalents):
`start:frontend`, `start:backend`, `start:fullstack`,
`restart:frontend`, `restart:backend`, `restart:fullstack`,
`stop:frontend`, `stop:backend`, `stop:fullstack`, `build`,
`github-put-version-to-github`, `github-get-version-from-github`.

## Validation

- Start the app using the scripts to validate changes.
- Always stop frontend/backend processes after validation.
- Log errors to `error.log` at the root. Self-correct; if the same error repeats after multiple approaches, stop and ask the user.

## UI/UX

- Desktop-first (1920×1080 target), mobile-ready as a plus.
- Professional/modern theme, pastel and matte palette.

## Instructions files

- `instructions/00-agent-operating-rules.md` — maintenance and execution protocol
- `instructions/01-project-context-and-data-model.md` — project goals and data model
- `instructions/02-architecture-and-dev-rules.md` — tech stack and conventions
- `instructions/03-ui-ux-guidelines.md` — design system
- `instructions/04-agent-instructions.md` — permissions, scripts, LLM API keys

## Backend structure

- `backend/src/index.js` — Express entry, mounts all routes
- `backend/src/db/` — connection.js (singleton), schema.sql (DDL), migrate.js
- `backend/src/llm/` — client.js (unified, fallback: Groq→Cerebras, 1.5s rate limit), groq-client.js, cerebras-client.js, prompts.js, structured-output.js
- `backend/src/services/` — document, analysis, concept, category, relation, search, graph, chat, embedding, operation-log
- `backend/src/routes/` — one file per resource group
- `backend/.env` — GROQ_API_KEY, CEREBRAS_API_KEY, DB_PATH

## Analysis review flow

Document status: `pending → extracting → analyzing → reviewing → ready`

After LLM analysis, results are staged in `documents.review_payload` (JSON) with inconsistency detection against existing data. Frontend polls status and opens `review-modal.vue` when `reviewing`. User toggles override/ignore per item, then confirms (ingest) or discards.

Key endpoints:
- `GET /api/documents/:id/review` — fetch review payload
- `POST /api/documents/:id/confirm-review` — apply selected decisions
- `POST /api/documents/:id/discard-review` — discard and mark ready

## Frontend structure

- `frontend/src/views/` — dashboard, documents, graph, search, chat
- `frontend/src/components/` — layout/ (app-shell, sidebar-nav, page-header), shared/ (stat-card, loading-spinner, tag-badge, operations-panel), documents/ (review-modal)
- `frontend/src/api/client.js` — fetch wrapper with `/api` base URL
- `frontend/src/router/index.js` — lazy-loaded routes
- `frontend/src/assets/styles/variables.css` — design tokens (pastel/matte palette)
