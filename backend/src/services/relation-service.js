import db from '../db/connection.js';

export function getRelations({ type, source, target, page = 1, limit = 50 } = {}) {
	let query = 'SELECT * FROM relations';
	const params = [];
	const conditions = [];

	if (type) {
		conditions.push('relation_type = ?');
		params.push(type);
	}
	if (source) {
		conditions.push('(source_id = ? AND source_type = ?)');
		params.push(Number(source), 'concept');
	}
	if (target) {
		conditions.push('(target_id = ? AND target_type = ?)');
		params.push(Number(target), 'concept');
	}

	if (conditions.length) {
		query += ' WHERE ' + conditions.join(' AND ');
	}

	query += ' ORDER BY strength DESC';
	query += ' LIMIT ? OFFSET ?';
	params.push(limit, (page - 1) * limit);

	return db.prepare(query).all(...params);
}

export function createRelation({ source_id, target_id, relation_type, strength, description, evidence }) {
	const info = db.prepare(`INSERT INTO relations
		(source_id, target_id, source_type, target_type, relation_type, strength, description, evidence)
		VALUES (?, ?, 'concept', 'concept', ?, ?, ?, ?)`)
		.run(source_id, target_id, relation_type || 'related_to', strength || 0.5, description || '', evidence || '');

	return db.prepare('SELECT * FROM relations WHERE id = ?').get(info.lastInsertRowid);
}

export function updateRelation(id, { relation_type, strength, description }) {
	const rel = db.prepare('SELECT * FROM relations WHERE id = ?').get(id);
	if (!rel) return null;

	db.prepare(`UPDATE relations SET
		relation_type = COALESCE(?, relation_type),
		strength = COALESCE(?, strength),
		description = COALESCE(?, description)
		WHERE id = ?`)
		.run(relation_type, strength, description, id);

	return db.prepare('SELECT * FROM relations WHERE id = ?').get(id);
}

export function deleteRelation(id) {
	const rel = db.prepare('SELECT * FROM relations WHERE id = ?').get(id);
	if (!rel) return null;
	db.prepare('DELETE FROM relations WHERE id = ?').run(id);
	return rel;
}

export function getRelationCount() {
	return db.prepare('SELECT COUNT(*) as count FROM relations').get().count;
}
