import db from '../db/connection.js';

export function getCategories() {
	return db.prepare('SELECT * FROM categories ORDER BY id').all();
}

export function getCategory(id) {
	return db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
}

export function createCategory({ name, description, parent_id }) {
	const info = db.prepare('INSERT INTO categories (name, description, parent_id) VALUES (?, ?, ?)')
		.run(name, description || '', parent_id || null);
	return getCategory(info.lastInsertRowid);
}

export function updateCategory(id, { name, description, parent_id }) {
	const cat = getCategory(id);
	if (!cat) return null;

	db.prepare(`UPDATE categories SET
		name = COALESCE(?, name),
		description = COALESCE(?, description),
		parent_id = COALESCE(?, parent_id)
		WHERE id = ?`)
		.run(name, description, parent_id, id);

	return getCategory(id);
}

export function deleteCategory(id) {
	const cat = getCategory(id);
	if (!cat) return null;
	db.prepare('DELETE FROM categories WHERE id = ?').run(id);
	return cat;
}
