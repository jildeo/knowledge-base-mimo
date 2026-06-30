import { complete as groqComplete, completeJSON as groqCompleteJSON } from './groq-client.js';
import { complete as cerebrasComplete, completeJSON as cerebrasCompleteJSON } from './cerebras-client.js';
import { addOperation } from '../services/operation-log.js';

const RATE_LIMIT_MS = 1500;
let lastCallTime = 0;

async function rateLimit() {
	const now = Date.now();
	const elapsed = now - lastCallTime;
	if (elapsed < RATE_LIMIT_MS) {
		await new Promise((r) => setTimeout(r, RATE_LIMIT_MS - elapsed));
	}
	lastCallTime = Date.now();
}

const providers = [
	{ name: 'Groq', complete: groqComplete, completeJSON: groqCompleteJSON },
	{ name: 'Cerebras', complete: cerebrasComplete, completeJSON: cerebrasCompleteJSON },
];

export async function complete(prompt, opts = {}) {
	await rateLimit();

	for (const provider of providers) {
		const opId = addOperation({
			type: 'llm',
			provider: provider.name,
			action: 'complete',
			status: 'running',
			detail: prompt.substring(0, 120) + (prompt.length > 120 ? '...' : ''),
		});

		try {
			const start = Date.now();
			const result = await provider.complete(prompt, opts);
			const ms = Date.now() - start;

			addOperation({
				id: opId,
				status: 'success',
				detail: `${provider.name} responded in ${ms}ms`,
				ms,
			});

			return result;
		} catch (err) {
			addOperation({
				id: opId,
				status: 'error',
				detail: `${provider.name} failed: ${err.message}`,
			});
			console.error(`${provider.name} failed:`, err.message);
		}
	}

	throw new Error('All LLM providers failed');
}

export async function completeJSON(prompt, schema, opts = {}) {
	await rateLimit();

	for (const provider of providers) {
		const opId = addOperation({
			type: 'llm',
			provider: provider.name,
			action: 'completeJSON',
			status: 'running',
			detail: prompt.substring(0, 120) + (prompt.length > 120 ? '...' : ''),
		});

		try {
			const start = Date.now();
			const result = await provider.completeJSON(prompt, schema, opts);
			const ms = Date.now() - start;

			addOperation({
				id: opId,
				status: 'success',
				detail: `${provider.name} responded in ${ms}ms`,
				ms,
			});

			return result;
		} catch (err) {
			addOperation({
				id: opId,
				status: 'error',
				detail: `${provider.name} failed: ${err.message}`,
			});
			console.error(`${provider.name} failed:`, err.message);
		}
	}

	throw new Error('All LLM providers failed');
}

export default { complete, completeJSON };
