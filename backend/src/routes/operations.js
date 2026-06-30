import { Router } from 'express';
import { getOperations, clearOperations } from '../services/operation-log.js';

const router = Router();

router.get('/', (req, res) => {
	const { since, limit } = req.query;
	const ops = getOperations({
		since: since ? Number(since) : undefined,
		limit: limit ? Number(limit) : 50,
	});
	res.json({ operations: ops });
});

router.delete('/', (req, res) => {
	clearOperations();
	res.json({ cleared: true });
});

export default router;
