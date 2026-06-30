import { Router } from 'express';
import { search, searchByVector, searchHybrid } from '../services/search-service.js';

const router = Router();

router.get('/', async (req, res, next) => {
	try {
		const { q, type, limit, mode } = req.query;
		if (!q) return res.status(400).json({ error: 'Query parameter "q" is required' });

		const lim = limit ? Number(limit) : 20;

		if (mode === 'vector') {
			const results = await searchByVector(q, { limit: lim });
			return res.json({ results });
		}

		if (mode === 'hybrid') {
			const results = await searchHybrid(q, { limit: lim });
			return res.json({ results });
		}

		const results = search(q, { type: type || 'all', limit: lim });
		res.json({ results });
	} catch (err) {
		next(err);
	}
});

export default router;
