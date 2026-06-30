import { Router } from 'express';
import { getRelations, createRelation, updateRelation, deleteRelation } from '../services/relation-service.js';

const router = Router();

router.get('/', (req, res) => {
	const { type, source, target, page, limit } = req.query;
	const relations = getRelations({
		type,
		source,
		target,
		page: page ? Number(page) : 1,
		limit: limit ? Number(limit) : 50,
	});
	res.json({ relations });
});

router.post('/', (req, res) => {
	const relation = createRelation(req.body);
	res.status(201).json(relation);
});

router.patch('/:id', (req, res) => {
	const relation = updateRelation(Number(req.params.id), req.body);
	if (!relation) return res.status(404).json({ error: 'Relation not found' });
	res.json(relation);
});

router.delete('/:id', (req, res) => {
	const relation = deleteRelation(Number(req.params.id));
	if (!relation) return res.status(404).json({ error: 'Relation not found' });
	res.json({ deleted: true });
});

export default router;
