PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

------------------------------------------------------------
-- DOCUMENTS — raw uploaded files
------------------------------------------------------------
CREATE TABLE IF NOT EXISTS documents (
	id            INTEGER PRIMARY KEY AUTOINCREMENT,
	filename      TEXT    NOT NULL,
	file_type     TEXT    NOT NULL,
	file_size     INTEGER NOT NULL DEFAULT 0,
	raw_text      TEXT    NOT NULL DEFAULT '',
	char_count    INTEGER NOT NULL DEFAULT 0,
	word_count    INTEGER NOT NULL DEFAULT 0,
	page_count    INTEGER DEFAULT NULL,
	status        TEXT    NOT NULL DEFAULT 'pending',
	error_message TEXT    DEFAULT NULL,
	review_payload TEXT   DEFAULT NULL,
	metadata      TEXT    DEFAULT '{}',
	created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
	updated_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

------------------------------------------------------------
-- CHUNKS — text segments from documents
------------------------------------------------------------
CREATE TABLE IF NOT EXISTS chunks (
	id              INTEGER PRIMARY KEY AUTOINCREMENT,
	document_id     INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
	chunk_index     INTEGER NOT NULL,
	start_offset    INTEGER NOT NULL DEFAULT 0,
	end_offset      INTEGER NOT NULL DEFAULT 0,
	char_count      INTEGER NOT NULL DEFAULT 0,
	content         TEXT    NOT NULL,
	summary         TEXT    DEFAULT NULL,
	embedding       BLOB   DEFAULT NULL,
	created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
	UNIQUE(document_id, chunk_index)
);

------------------------------------------------------------
-- CATEGORIES — classification taxonomy
------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
	id          INTEGER PRIMARY KEY AUTOINCREMENT,
	name        TEXT    NOT NULL UNIQUE,
	parent_id   INTEGER REFERENCES categories(id) ON DELETE SET NULL,
	description TEXT    DEFAULT NULL,
	created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO categories (id, name, description) VALUES
	(1, 'General',        'Unclassified documents'),
	(2, 'Technical',      'Software, hardware, engineering'),
	(3, 'Business',       'Finance, strategy, operations'),
	(4, 'Research',       'Academic, scientific, studies'),
	(5, 'Creative',       'Writing, design, art');

------------------------------------------------------------
-- CONCEPTS — extracted entities / topics
------------------------------------------------------------
CREATE TABLE IF NOT EXISTS concepts (
	id              INTEGER PRIMARY KEY AUTOINCREMENT,
	name            TEXT    NOT NULL,
	description     TEXT    DEFAULT NULL,
	concept_type    TEXT    NOT NULL DEFAULT 'topic',
	frequency       INTEGER NOT NULL DEFAULT 1,
	importance      REAL    NOT NULL DEFAULT 0.5,
	metadata        TEXT    DEFAULT '{}',
	created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
	updated_at      TEXT    NOT NULL DEFAULT (datetime('now')),
	UNIQUE(name, concept_type)
);

CREATE INDEX IF NOT EXISTS idx_concepts_name ON concepts(name);
CREATE INDEX IF NOT EXISTS idx_concepts_type ON concepts(concept_type);

------------------------------------------------------------
-- DOCUMENT ↔ CONCEPT junction
------------------------------------------------------------
CREATE TABLE IF NOT EXISTS document_concepts (
	document_id  INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
	concept_id   INTEGER NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
	role         TEXT    DEFAULT 'mentioned',
	relevance    REAL    NOT NULL DEFAULT 0.5,
	PRIMARY KEY (document_id, concept_id)
);

------------------------------------------------------------
-- CHUNK ↔ CONCEPT junction
------------------------------------------------------------
CREATE TABLE IF NOT EXISTS chunk_concepts (
	chunk_id    INTEGER NOT NULL REFERENCES chunks(id) ON DELETE CASCADE,
	concept_id  INTEGER NOT NULL REFERENCES concepts(id) ON DELETE CASCADE,
	relevance   REAL    NOT NULL DEFAULT 0.5,
	PRIMARY KEY (chunk_id, concept_id)
);

------------------------------------------------------------
-- CATEGORY ↔ DOCUMENT junction
------------------------------------------------------------
CREATE TABLE IF NOT EXISTS document_categories (
	document_id  INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
	category_id  INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
	confidence   REAL    NOT NULL DEFAULT 0.5,
	PRIMARY KEY (document_id, category_id)
);

------------------------------------------------------------
-- RELATIONS — edges between concepts
------------------------------------------------------------
CREATE TABLE IF NOT EXISTS relations (
	id              INTEGER PRIMARY KEY AUTOINCREMENT,
	source_id       INTEGER NOT NULL,
	target_id       INTEGER NOT NULL,
	source_type     TEXT    NOT NULL DEFAULT 'concept',
	target_type     TEXT    NOT NULL DEFAULT 'concept',
	relation_type   TEXT    NOT NULL DEFAULT 'related_to',
	strength        REAL    NOT NULL DEFAULT 0.5,
	description     TEXT    DEFAULT NULL,
	evidence        TEXT    DEFAULT NULL,
	created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
	UNIQUE(source_id, source_type, target_id, target_type, relation_type)
);

CREATE INDEX IF NOT EXISTS idx_relations_source ON relations(source_id, source_type);
CREATE INDEX IF NOT EXISTS idx_relations_target ON relations(target_id, target_type);
CREATE INDEX IF NOT EXISTS idx_relations_type   ON relations(relation_type);

------------------------------------------------------------
-- ANALYSES — LLM analysis results
------------------------------------------------------------
CREATE TABLE IF NOT EXISTS analyses (
	id              INTEGER PRIMARY KEY AUTOINCREMENT,
	document_id     INTEGER REFERENCES documents(id) ON DELETE CASCADE,
	chunk_id        INTEGER REFERENCES chunks(id) ON DELETE SET NULL,
	analysis_type   TEXT    NOT NULL,
	model_used      TEXT    NOT NULL DEFAULT 'llama-3.3-70b-versatile',
	result_json     TEXT    NOT NULL DEFAULT '{}',
	token_count     INTEGER DEFAULT NULL,
	processing_ms   INTEGER DEFAULT NULL,
	error           TEXT    DEFAULT NULL,
	created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_analyses_doc    ON analyses(document_id);
CREATE INDEX IF NOT EXISTS idx_analyses_type   ON analyses(analysis_type);

------------------------------------------------------------
-- CHAT_MESSAGES — conversation history
------------------------------------------------------------
CREATE TABLE IF NOT EXISTS chat_messages (
	id           INTEGER PRIMARY KEY AUTOINCREMENT,
	session_id   TEXT    NOT NULL DEFAULT 'default',
	role         TEXT    NOT NULL CHECK(role IN ('user', 'assistant', 'system')),
	content      TEXT    NOT NULL,
	sources      TEXT    DEFAULT '[]',
	token_count  INTEGER DEFAULT NULL,
	created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_chat_session ON chat_messages(session_id, created_at);

------------------------------------------------------------
-- FTS5 virtual tables
------------------------------------------------------------
CREATE VIRTUAL TABLE IF NOT EXISTS documents_fts USING fts5(
	content,
	filename,
	tokenize='porter unicode61'
);

CREATE VIRTUAL TABLE IF NOT EXISTS chunks_fts USING fts5(
	content,
	summary,
	tokenize='porter unicode61'
);

CREATE TRIGGER IF NOT EXISTS documents_ai AFTER INSERT ON documents BEGIN
	INSERT INTO documents_fts(rowid, content, filename)
	VALUES (new.id, new.raw_text, new.filename);
END;

CREATE TRIGGER IF NOT EXISTS documents_ad AFTER DELETE ON documents BEGIN
	INSERT INTO documents_fts(documents_fts, rowid, content, filename)
	VALUES ('delete', old.id, old.raw_text, old.filename);
END;

CREATE TRIGGER IF NOT EXISTS chunks_ai AFTER INSERT ON chunks BEGIN
	INSERT INTO chunks_fts(rowid, content, summary)
	VALUES (new.id, new.content, new.summary);
END;

CREATE TRIGGER IF NOT EXISTS chunks_ad AFTER DELETE ON chunks BEGIN
	INSERT INTO chunks_fts(chunks_fts, rowid, content, summary)
	VALUES ('delete', old.id, old.content, old.summary);
END;
