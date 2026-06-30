import { Router } from 'express';
import db from '../db/connection.js';

const router = Router();

router.get('/', (req, res) => {
	const { document_id, type, limit } = req.query;
	let query = 'SELECT * FROM analyses';
	const params = [];
	const conditions = [];

	if (document_id) {
		conditions.push('document_id = ?');
		params.push(Number(document_id));
	}
	if (type) {
		conditions.push('analysis_type = ?');
		params.push(type);
	}

	if (conditions.length) {
		query += ' WHERE ' + conditions.join(' AND ');
	}

	query += ' ORDER BY created_at DESC';
	query += ' LIMIT ?';
	params.push(limit ? Number(limit) : 50);

	const analyses = db.prepare(query).all(...params);
	res.json({ analyses });
});

router.get('/:id', (req, res) => {
	const analysis = db.prepare('SELECT * FROM analyses WHERE id = ?').get(Number(req.params.id));
	if (!analysis) return res.status(404).json({ error: 'Analysis not found' });
	res.json(analysis);
});

export default router;
