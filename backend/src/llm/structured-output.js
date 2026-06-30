import { completeJSON } from './groq-client.js';

export async function extractEntities(text) {
	const prompt = `Extract important concepts from this text:\n\n${text}`;
	return completeJSON(prompt, null, {
		system: 'Extract entities. Return JSON with "concepts" array.',
	});
}

export async function classifyDocument(text, categories) {
	const categoryList = categories.map((c) => `- ${c.name}: ${c.description || ''}`).join('\n');
	const prompt = `Classify this text into categories:\n${categoryList}\n\nText:\n${text}`;
	return completeJSON(prompt, null, {
		system: 'Classify documents. Return JSON with "classifications" array.',
	});
}

export async function summarizeText(text) {
	const prompt = `Summarize this text in 2-3 sentences:\n\n${text}`;
	return completeJSON(prompt, null, {
		system: 'Summarize text. Return JSON with "summary" field.',
	});
}

export async function extractRelations(concepts, text) {
	const conceptList = concepts.map((c) => c.name).join(', ');
	const prompt = `Given concepts: ${conceptList}\n\nIdentify relationships in this text:\n\n${text}`;
	return completeJSON(prompt, null, {
		system: 'Extract relations between concepts. Return JSON with "relations" array.',
	});
}
