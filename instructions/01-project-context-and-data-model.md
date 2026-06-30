# Project Context
Local knowledge base app — ingest documents (PDF, Word, Excel, CSV, Markdown, Text, DrawIO, SVG), analyze with LLM, extract concepts & relations, visualize as a knowledge graph, search, and chat (RAG). Generic core, reusable for different domains.

## 1. Project Goal
Knowledge center that ingests assorted information, analyzes and classifies it, creates relations between concepts, and provides insights via search and chat. Uses Groq/Cerebras LLMs for analysis, SQLite for storage, and graphology for graph visualization.

## 2. Dev Run Setup
- **Ports:** backend:5471, frontend:5472
- **Database:** SQLite file at `data/knowledge.db` (auto-created)
- **LLM:** Groq (primary) + Cerebras (fallback) via API keys in `backend/.env`

## 3. Data Model
- **documents** — uploaded files with status tracking (pending → extracting → analyzing → reviewing → ready), `review_payload` column stores pending changes as JSON
- **chunks** — text segments (~3000 chars, paragraph-boundary chunking)
- **categories** — classification taxonomy (5 seeded root categories)
- **concepts** — extracted entities/topics (deduped by name + type)
- **document_concepts, chunk_concepts** — junction tables with relevance scores
- **relations** — typed edges between concepts (related_to, depends_on, contradicts, supports, is_part_of)
- **analyses** — LLM analysis results stored as JSON
- **chat_messages** — conversation history for RAG chat
- **documents_fts, chunks_fts** — FTS5 virtual tables for full-text search
