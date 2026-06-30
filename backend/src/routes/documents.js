import { Router } from 'express';
import multer from 'multer';
import {
	uploadDocument,
	getDocument,
	getDocuments,
	deleteDocument,
	getChunks,
} from '../services/document-service.js';
import {
	analyzeDocument,
	getReviewPayload,
	confirmReview,
	discardReview,
} from '../services/analysis-service.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

router.post('/', upload.single('file'), async (req, res, next) => {
	try {
		if (!req.file) {
			return res.status(400).json({ error: 'No file provided' });
		}
		const doc = await uploadDocument(req.file);
		analyzeDocument(doc.id).catch((err) => {
			console.error('Analysis failed:', err.message);
		});
		res.status(201).json(doc);
	} catch (err) {
		next(err);
	}
});

router.get('/', (req, res) => {
	const { status, category, page, limit } = req.query;
	const docs = getDocuments({
		status,
		category: category ? Number(category) : undefined,
		page: page ? Number(page) : 1,
		limit: limit ? Number(limit) : 20,
	});
	res.json({ documents: docs });
});

router.get('/:id', (req, res) => {
	const doc = getDocument(Number(req.params.id));
	if (!doc) return res.status(404).json({ error: 'Document not found' });
	res.json(doc);
});

router.get('/:id/chunks', (req, res) => {
	const chunks = getChunks(Number(req.params.id));
	res.json({ chunks });
});

router.get('/:id/review', (req, res) => {
	const payload = getReviewPayload(Number(req.params.id));
	if (!payload) return res.status(404).json({ error: 'No review payload found' });
	res.json(payload);
});

router.post('/:id/confirm-review', (req, res, next) => {
	try {
		const { decisions } = req.body;
		if (!Array.isArray(decisions)) {
			return res.status(400).json({ error: 'decisions array is required' });
		}
		const doc = confirmReview(Number(req.params.id), decisions);
		if (!doc) return res.status(404).json({ error: 'Document not found' });
		res.json(doc);
	} catch (err) {
		next(err);
	}
});

router.post('/:id/discard-review', (req, res, next) => {
	try {
		const doc = discardReview(Number(req.params.id));
		if (!doc) return res.status(404).json({ error: 'Document not found' });
		res.json(doc);
	} catch (err) {
		next(err);
	}
});

router.post('/:id/reanalyze', async (req, res, next) => {
	try {
		const doc = getDocument(Number(req.params.id));
		if (!doc) return res.status(404).json({ error: 'Document not found' });
		analyzeDocument(doc.id).catch((err) => {
			console.error('Reanalysis failed:', err.message);
		});
		res.json({ status: 'analysis started' });
	} catch (err) {
		next(err);
	}
});

router.delete('/:id', (req, res) => {
	const doc = deleteDocument(Number(req.params.id));
	if (!doc) return res.status(404).json({ error: 'Document not found' });
	res.json({ deleted: true });
});

export default router;
