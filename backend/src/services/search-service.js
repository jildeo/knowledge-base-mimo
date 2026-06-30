import db from '../db/connection.js';
import { embed, cosineSimilarity, deserializeEmbedding } from './embedding-service.js';

export function search(query, { type = 'all', limit = 20 } = {}) {
	const results = [];

	if (type === 'all' || type === 'documents') {
		const docs = db.prepare(`
			SELECT d.*, rank FROM documents_fts
			JOIN documents d ON documents_fts.rowid = d.id
			WHERE documents_fts MATCH ?
			ORDER BY rank
			LIMIT ?
		`).all(query, limit);
		results.push(...docs.map((d) => ({ ...d, result_type: 'document' })));
	}

	if (type === 'all' || type === 'chunks') {
		const chunks = db.prepare(`
			SELECT c.*, d.filename, rank FROM chunks_fts
			JOIN chunks c ON chunks_fts.rowid = c.id
			JOIN documents d ON c.document_id = d.id
			WHERE chunks_fts MATCH ?
			ORDER BY rank
			LIMIT ?
		`).all(query, limit);
		results.push(...chunks.map((c) => ({
			id: c.id,
			title: c.filename,
			content: c.content,
			summary: c.summary,
			result_type: 'chunk',
		})));
	}

	if (type === 'all' || type === 'concepts') {
		const concepts = db.prepare(`
			SELECT * FROM concepts
			WHERE name LIKE ? OR description LIKE ?
			ORDER BY frequency DESC
			LIMIT ?
		`).all(`%${query}%`, `%${query}%`, limit);
		results.push(...concepts.map((c) => ({
			id: c.id,
			title: c.name,
			content: c.description,
			result_type: 'concept',
		})));
	}

	return results.slice(0, limit);
}

export async function searchByVector(query, { limit = 10 } = {}) {
	const queryEmbedding = await embed(query);

	const chunks = db.prepare(`
		SELECT c.*, d.filename FROM chunks c
		JOIN documents d ON c.document_id = d.id
		WHERE c.embedding IS NOT NULL
	`).all();

	const scored = chunks
		.map((c) => {
			const vec = deserializeEmbedding(c.embedding);
			return { ...c, score: vec ? cosineSimilarity(queryEmbedding, vec) : 0 };
		})
		.filter((c) => c.score > 0.3)
		.sort((a, b) => b.score - a.score)
		.slice(0, limit);

	return scored;
}

export async function searchHybrid(query, { limit = 10 } = {}) {
	const ftsResults = [];
	try {
		const chunks = db.prepare(`
			SELECT c.*, d.filename, rank FROM chunks_fts
			JOIN chunks c ON chunks_fts.rowid = c.id
			JOIN documents d ON c.document_id = d.id
			WHERE chunks_fts MATCH ?
			ORDER BY rank
			LIMIT ?
		`).all(query, limit);
		ftsResults.push(...chunks.map((c) => ({ ...c, source: 'fts' })));
	} catch {
		// FTS query failed, skip
	}

	let vectorResults = [];
	try {
		vectorResults = await searchByVector(query, { limit });
		vectorResults = vectorResults.map((c) => ({ ...c, source: 'vector' }));
	} catch {
		// No embeddings yet, skip
	}

	const seen = new Set();
	const merged = [];

	for (const r of [...ftsResults, ...vectorResults]) {
		if (!seen.has(r.id)) {
			seen.add(r.id);
			merged.push(r);
		}
	}

	return merged.slice(0, limit);
}

export async function searchChunksForRAG(query, limit = 5) {
	const hybrid = await searchHybrid(query, { limit });
	if (hybrid.length > 0) return hybrid;

	return db.prepare(`
		SELECT c.*, d.filename FROM chunks c
		JOIN documents d ON c.document_id = d.id
		WHERE c.content LIKE ?
		LIMIT ?
	`).all(`%${query}%`, limit);
}
