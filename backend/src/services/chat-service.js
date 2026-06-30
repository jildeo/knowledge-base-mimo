import { complete } from '../llm/groq-client.js';
import { searchChunksForRAG } from './search-service.js';
import db from '../db/connection.js';

const SYSTEM_PROMPT = `You are a helpful assistant answering questions about a knowledge base.
Use the provided context to answer questions. If the context doesn't contain enough information, say so.
Be concise and cite your sources when possible.`;

export async function chat(message, sessionId = 'default') {
	db.prepare('INSERT INTO chat_messages (session_id, role, content) VALUES (?, ?, ?)')
		.run(sessionId, 'user', message);

	const contextChunks = await searchChunksForRAG(message, 5);

	const context = contextChunks.length > 0
		? `Context from the knowledge base:\n${contextChunks.map((c, i) => `[${i + 1}] (${c.filename}) ${c.content}`).join('\n\n')}`
		: 'No relevant context found in the knowledge base.';

	const prompt = `${context}\n\nQuestion: ${message}`;

	const response = await complete(prompt, { system: SYSTEM_PROMPT });

	const sources = contextChunks.map((c) => ({
		chunk_id: c.id,
		filename: c.filename,
		content: c.content.substring(0, 200),
	}));

	db.prepare('INSERT INTO chat_messages (session_id, role, content, sources) VALUES (?, ?, ?, ?)')
		.run(sessionId, 'assistant', response, JSON.stringify(sources));

	return { message: response, sources };
}

export function getChatHistory(sessionId = 'default', limit = 50) {
	return db.prepare('SELECT * FROM chat_messages WHERE session_id = ? ORDER BY created_at ASC LIMIT ?')
		.all(sessionId, limit);
}

export function clearChatHistory(sessionId = 'default') {
	db.prepare('DELETE FROM chat_messages WHERE session_id = ?').run(sessionId);
}
