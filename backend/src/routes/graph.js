import { Router } from 'express';
import { getGraphData, getSubgraph, getGraphStats, buildGraph } from '../services/graph-service.js';

const router = Router();

router.get('/', (req, res) => {
	const data = getGraphData();
	res.json(data);
});

router.get('/stats', (req, res) => {
	const stats = getGraphStats();
	res.json(stats);
});

router.get('/subgraph/:conceptId', (req, res) => {
	const data = getSubgraph(Number(req.params.conceptId));
	res.json(data);
});

router.post('/rebuild', (req, res) => {
	buildGraph();
	res.json({ status: 'rebuilt' });
});

export default router;
