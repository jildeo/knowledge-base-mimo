import { Router } from 'express';
import { getConcepts, getConcept, createConcept, updateConcept, deleteConcept } from '../services/concept-service.js';

const router = Router();

router.get('/', (req, res) => {
	const { type, search, page, limit } = req.query;
	const concepts = getConcepts({
		type,
		search,
		page: page ? Number(page) : 1,
		limit: limit ? Number(limit) : 20,
	});
	res.json({ concepts });
});

router.get('/:id', (req, res) => {
	const concept = getConcept(Number(req.params.id));
	if (!concept) return res.status(404).json({ error: 'Concept not found' });
	res.json(concept);
});

router.post('/', (req, res) => {
	const concept = createConcept(req.body);
	res.status(201).json(concept);
});

router.patch('/:id', (req, res) => {
	const concept = updateConcept(Number(req.params.id), req.body);
	if (!concept) return res.status(404).json({ error: 'Concept not found' });
	res.json(concept);
});

router.delete('/:id', (req, res) => {
	const concept = deleteConcept(Number(req.params.id));
	if (!concept) return res.status(404).json({ error: 'Concept not found' });
	res.json({ deleted: true });
});

export default router;
