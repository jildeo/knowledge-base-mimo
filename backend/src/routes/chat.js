import { Router } from 'express';
import { chat, getChatHistory, clearChatHistory } from '../services/chat-service.js';

const router = Router();

router.post('/', async (req, res, next) => {
	try {
		const { message, session_id } = req.body;
		if (!message) return res.status(400).json({ error: 'Message is required' });

		const result = await chat(message, session_id);
		res.json(result);
	} catch (err) {
		next(err);
	}
});

router.get('/history', (req, res) => {
	const { session_id, limit } = req.query;
	const history = getChatHistory(session_id, limit ? Number(limit) : 50);
	res.json({ messages: history });
});

router.delete('/history', (req, res) => {
	const { session_id } = req.query;
	clearChatHistory(session_id);
	res.json({ deleted: true });
});

export default router;
