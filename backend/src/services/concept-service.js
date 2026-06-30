import db from '../db/connection.js';

export function getConcepts({ type, search, page = 1, limit = 20 } = {}) {
	let query = 'SELECT * FROM concepts';
	const params = [];
	const conditions = [];

	if (type) {
		conditions.push('concept_type = ?');
		params.push(type);
	}
	if (search) {
		conditions.push('name LIKE ?');
		params.push(`%${search}%`);
	}

	if (conditions.length) {
		query += ' WHERE ' + conditions.join(' AND ');
	}

	query += ' ORDER BY frequency DESC, importance DESC';
	query += ' LIMIT ? OFFSET ?';
	params.push(limit, (page - 1) * limit);

	return db.prepare(query).all(...params);
}

export function getConcept(id) {
	return db.prepare('SELECT * FROM concepts WHERE id = ?').get(id);
}

export function createConcept({ name, description, concept_type }) {
	const info = db.prepare('INSERT INTO concepts (name, description, concept_type) VALUES (?, ?, ?)')
		.run(name, description || '', concept_type || 'topic');
	return getConcept(info.lastInsertRowid);
}

export function updateConcept(id, { name, description, concept_type, importance }) {
	const concept = getConcept(id);
	if (!concept) return null;

	db.prepare(`UPDATE concepts SET
		name = COALESCE(?, name),
		description = COALESCE(?, description),
		concept_type = COALESCE(?, concept_type),
		importance = COALESCE(?, importance),
		updated_at = datetime('now')
		WHERE id = ?`)
		.run(name, description, concept_type, importance, id);

	return getConcept(id);
}

export function deleteConcept(id) {
	const concept = getConcept(id);
	if (!concept) return null;
	db.prepare('DELETE FROM concepts WHERE id = ?').run(id);
	return concept;
}

export function getConceptCount() {
	return db.prepare('SELECT COUNT(*) as count FROM concepts').get().count;
}
