import db from '../db/connection.js';
import { extractEntities, classifyDocument, summarizeText, extractRelations } from '../llm/structured-output.js';
import { embed, serializeEmbedding } from './embedding-service.js';
import { addOperation } from './operation-log.js';

export async function analyzeDocument(docId) {
	const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(docId);
	if (!doc) throw new Error('Document not found');

	db.prepare('UPDATE documents SET status = ? WHERE id = ?').run('analyzing', docId);

	addOperation({
		type: 'analysis',
		action: 'start',
		status: 'running',
		detail: `Analyzing "${doc.filename}"`,
	});

	const chunks = db.prepare('SELECT * FROM chunks WHERE document_id = ? ORDER BY chunk_index').all(docId);
	const categories = db.prepare('SELECT * FROM categories').all();

	const existingConcepts = db.prepare('SELECT * FROM concepts').all();
	const existingRelations = db.prepare('SELECT * FROM relations').all();

	addOperation({
		type: 'analysis',
		action: 'context',
		status: 'success',
		detail: `${chunks.length} chunks, ${existingConcepts.length} existing concepts, ${existingRelations.length} existing relations`,
	});

	const allExtractedConcepts = [];
	const allExtractedClassifications = [];
	const chunkSummaries = [];

	for (let i = 0; i < chunks.length; i++) {
		const chunk = chunks[i];
		try {
			addOperation({
				type: 'analysis',
				action: 'chunk',
				status: 'running',
				detail: `Processing chunk ${i + 1}/${chunks.length}`,
			});

			const entityResult = await extractEntities(chunk.content);
			const concepts = entityResult.concepts || [];
			allExtractedConcepts.push(...concepts);

			const classResult = await classifyDocument(chunk.content, categories);
			const classifications = classResult.classifications || [];
			allExtractedClassifications.push(...classifications);

			const summaryResult = await summarizeText(chunk.content);
			chunkSummaries.push({ chunkId: chunk.id, summary: summaryResult.summary || '' });

			if (summaryResult.summary) {
				db.prepare('UPDATE chunks SET summary = ? WHERE id = ?')
					.run(summaryResult.summary, chunk.id);
			}

			try {
				const embedding = await embed(chunk.content);
				const serialized = serializeEmbedding(embedding);
				db.prepare('UPDATE chunks SET embedding = ? WHERE id = ?')
					.run(serialized, chunk.id);
			} catch (err) {
				console.error(`Error embedding chunk ${chunk.id}:`, err.message);
			}

			db.prepare(`INSERT INTO analyses (document_id, chunk_id, analysis_type, result_json)
				VALUES (?, ?, 'full_analysis', ?)`)
				.run(docId, chunk.id, JSON.stringify({ concepts, classifications, summary: summaryResult.summary }));

			addOperation({
				type: 'analysis',
				action: 'chunk',
				status: 'success',
				detail: `Chunk ${i + 1}: ${concepts.length} concepts, ${classifications.length} categories`,
			});

		} catch (err) {
			console.error(`Error analyzing chunk ${chunk.id}:`, err.message);
			addOperation({
				type: 'analysis',
				action: 'chunk',
				status: 'error',
				detail: `Chunk ${i + 1} failed: ${err.message}`,
			});
		}
	}

	let extractedRelations = [];
	if (allExtractedConcepts.length > 1) {
		addOperation({
			type: 'analysis',
			action: 'relations',
			status: 'running',
			detail: `Extracting relations for ${allExtractedConcepts.length} concepts`,
		});

		try {
			const relResult = await extractRelations(allExtractedConcepts, doc.raw_text);
			extractedRelations = relResult.relations || [];

			addOperation({
				type: 'analysis',
				action: 'relations',
				status: 'success',
				detail: `Found ${extractedRelations.length} relations`,
			});
		} catch (err) {
			console.error('Error extracting relations:', err.message);
			addOperation({
				type: 'analysis',
				action: 'relations',
				status: 'error',
				detail: `Relation extraction failed: ${err.message}`,
			});
		}
	}

	// Deduplicate extracted concepts
	const uniqueConcepts = deduplicateConcepts(allExtractedConcepts);

	// Deduplicate extracted classifications
	const uniqueClassifications = deduplicateClassifications(allExtractedClassifications);

	// Build review payload with inconsistency detection
	const reviewPayload = buildReviewPayload(
		uniqueConcepts,
		extractedRelations,
		uniqueClassifications,
		existingConcepts,
		existingRelations,
		chunkSummaries
	);

	// Store review payload, set status to reviewing
	db.prepare('UPDATE documents SET review_payload = ?, status = ?, updated_at = datetime(\'now\') WHERE id = ?')
		.run(JSON.stringify(reviewPayload), 'reviewing', docId);

	addOperation({
		type: 'analysis',
		action: 'complete',
		status: 'success',
		detail: `Analysis complete: ${reviewPayload.concepts.length} concepts, ${reviewPayload.relations.length} relations, ${reviewPayload.categories.length} categories`,
	});

	return db.prepare('SELECT * FROM documents WHERE id = ?').get(docId);
}

function deduplicateConcepts(concepts) {
	const seen = new Map();
	for (const c of concepts) {
		const key = `${c.name}|${c.type || 'topic'}`;
		if (!seen.has(key)) {
			seen.set(key, { ...c, type: c.type || 'topic' });
		}
	}
	return Array.from(seen.values());
}

function deduplicateClassifications(classifications) {
	const byCategory = new Map();
	for (const c of classifications) {
		const existing = byCategory.get(c.category);
		if (!existing || (c.confidence || 0) > (existing.confidence || 0)) {
			byCategory.set(c.category, c);
		}
	}
	return Array.from(byCategory.values());
}

function buildReviewPayload(newConcepts, newRelations, newCategories, existingConcepts, existingRelations, chunkSummaries) {
	const summary = chunkSummaries.map((s) => s.summary).filter(Boolean).join('\n\n');

	const concepts = newConcepts.map((c) => {
		const match = existingConcepts.find(
			(e) => e.name.toLowerCase() === c.name.toLowerCase() && e.concept_type === c.type
		);

		if (match) {
			const descDiff = match.description && c.description &&
				match.description.toLowerCase() !== c.description.toLowerCase();
			if (descDiff) {
				return {
					...c,
					action: 'skip',
					existing: { id: match.id, description: match.description, concept_type: match.concept_type },
					inconsistency: `Concept exists with different description. Existing: "${match.description}". New: "${c.description}"`,
				};
			}
			return {
				...c,
				action: 'skip',
				existing: { id: match.id, description: match.description, concept_type: match.concept_type },
				inconsistency: null,
			};
		}

		const similar = existingConcepts.find(
			(e) => e.name.toLowerCase() === c.name.toLowerCase()
		);
		if (similar) {
			return {
				...c,
				action: 'create',
				existing: { id: similar.id, description: similar.description, concept_type: similar.concept_type },
				inconsistency: `Similar concept exists with different type: "${similar.concept_type}" vs "${c.type}"`,
			};
		}

		return { ...c, action: 'create', existing: null, inconsistency: null };
	});

	const relations = newRelations.map((r) => {
		const sourceConcept = concepts.find((c) => c.name === r.source);
		const targetConcept = concepts.find((c) => c.name === r.target);
		if (!sourceConcept || !targetConcept) {
			return { ...r, action: 'skip', existing: null, inconsistency: 'Source or target concept not found' };
		}

		const match = existingRelations.find(
			(e) => e.source_id === (sourceConcept.existing?.id || null) &&
				e.target_id === (targetConcept.existing?.id || null)
		);

		if (match) {
			if (match.relation_type !== (r.type || 'related_to')) {
				return {
					...r,
					action: 'skip',
					existing: { id: match.id, relation_type: match.relation_type, strength: match.strength },
					inconsistency: `Contradicts existing relation: "${match.relation_type}" vs "${r.type || 'related_to'}"`,
				};
			}
			return {
				...r,
				action: 'skip',
				existing: { id: match.id, relation_type: match.relation_type },
				inconsistency: null,
			};
		}

		return { ...r, action: 'create', existing: null, inconsistency: null };
	});

	const categories = newCategories.map((c) => ({
		...c,
		action: 'create',
		existing: null,
		inconsistency: null,
	}));

	return { summary, concepts, relations, categories };
}

export function getReviewPayload(docId) {
	const doc = db.prepare('SELECT review_payload FROM documents WHERE id = ?').get(docId);
	if (!doc || !doc.review_payload) return null;
	return JSON.parse(doc.review_payload);
}

export function confirmReview(docId, decisions) {
	const payload = getReviewPayload(docId);
	if (!payload) throw new Error('No review payload found');

	const decisionsMap = {};
	for (const d of decisions) {
		decisionsMap[`${d.type}:${d.index}`] = d.action;
	}

	// Process concepts
	for (let i = 0; i < payload.concepts.length; i++) {
		const c = payload.concepts[i];
		const decision = decisionsMap[`concept:${i}`] || c.action;
		if (decision === 'ignore') continue;

		const existing = db.prepare('SELECT id FROM concepts WHERE name = ? AND concept_type = ?')
			.get(c.name, c.type || 'topic');

		let conceptId;
		if (existing) {
			db.prepare('UPDATE concepts SET frequency = frequency + 1, updated_at = datetime(\'now\') WHERE id = ?')
				.run(existing.id);
			conceptId = existing.id;
		} else {
			const info = db.prepare('INSERT INTO concepts (name, description, concept_type) VALUES (?, ?, ?)')
				.run(c.name, c.description || '', c.type || 'topic');
			conceptId = info.lastInsertRowid;
		}

		db.prepare('INSERT OR IGNORE INTO document_concepts (document_id, concept_id) VALUES (?, ?)')
			.run(docId, conceptId);

		// Link to chunks
		const chunks = db.prepare('SELECT id FROM chunks WHERE document_id = ?').all(docId);
		for (const chunk of chunks) {
			if (chunk.content && chunk.content.toLowerCase().includes(c.name.toLowerCase())) {
				db.prepare('INSERT OR IGNORE INTO chunk_concepts (chunk_id, concept_id) VALUES (?, ?)')
					.run(chunk.id, conceptId);
			}
		}
	}

	// Process categories
	const chunks = db.prepare('SELECT id FROM chunks WHERE document_id = ?').all(docId);
	for (let i = 0; i < payload.categories.length; i++) {
		const c = payload.categories[i];
		const decision = decisionsMap[`category:${i}`] || c.action;
		if (decision === 'ignore') continue;

		const cat = db.prepare('SELECT id FROM categories WHERE name = ?').get(c.name);
		if (cat) {
			db.prepare('INSERT OR REPLACE INTO document_categories (document_id, category_id, confidence) VALUES (?, ?, ?)')
				.run(docId, cat.id, c.confidence || 0.5);
		}
	}

	// Process relations (after concepts exist in DB)
	for (let i = 0; i < payload.relations.length; i++) {
		const r = payload.relations[i];
		const decision = decisionsMap[`relation:${i}`] || r.action;
		if (decision === 'ignore') continue;

		const sourceConcept = db.prepare('SELECT id FROM concepts WHERE name = ?').get(r.source);
		const targetConcept = db.prepare('SELECT id FROM concepts WHERE name = ?').get(r.target);
		if (!sourceConcept || !targetConcept) continue;

		db.prepare(`INSERT OR IGNORE INTO relations
			(source_id, target_id, source_type, target_type, relation_type, strength, description)
			VALUES (?, ?, 'concept', 'concept', ?, ?, ?)`)
			.run(sourceConcept.id, targetConcept.id, r.type || 'related_to', r.strength || 0.5, r.description || '');
	}

	// Clear review payload, set status to ready
	db.prepare('UPDATE documents SET review_payload = NULL, status = ?, updated_at = datetime(\'now\') WHERE id = ?')
		.run('ready', docId);

	return db.prepare('SELECT * FROM documents WHERE id = ?').get(docId);
}

export function discardReview(docId) {
	db.prepare('UPDATE documents SET review_payload = NULL, status = ?, updated_at = datetime(\'now\') WHERE id = ?')
		.run('ready', docId);
	return db.prepare('SELECT * FROM documents WHERE id = ?').get(docId);
}

export function getAnalysisCount() {
	return db.prepare('SELECT COUNT(*) as count FROM analyses').get().count;
}
