import { Router } from 'express';
import { getChunk } from '../services/document-service.js';

const router = Router();

router.get('/:id', (req, res) => {
	const chunk = getChunk(Number(req.params.id));
	if (!chunk) return res.status(404).json({ error: 'Chunk not found' });
	res.json(chunk);
});

export default router;
