import { Router } from 'express';
import db from '../db/connection.js';

const router = Router();

router.get('/stats', (req, res) => {
	const documents = db.prepare('SELECT COUNT(*) as count FROM documents').get().count;
	const concepts = db.prepare('SELECT COUNT(*) as count FROM concepts').get().count;
	const relations = db.prepare('SELECT COUNT(*) as count FROM relations').get().count;
	const analyses = db.prepare('SELECT COUNT(*) as count FROM analyses').get().count;

	const recentDocs = db.prepare('SELECT id, filename, status, created_at FROM documents ORDER BY created_at DESC LIMIT 5').all();

	res.json({ documents, concepts, relations, analyses, recentDocs });
});

export default router;
