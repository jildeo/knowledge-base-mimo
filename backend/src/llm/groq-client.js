import Groq from 'groq-sdk';

let client = null;
let MODEL = null;

function getClient() {
	if (!client) {
		client = new Groq({ apiKey: process.env.GROQ_API_KEY });
		MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';
	}
	return client;
}

export async function complete(prompt, { system = '', temperature = 0.3, maxTokens = 4096 } = {}) {
	const c = getClient();
	const messages = [];
	if (system) messages.push({ role: 'system', content: system });
	messages.push({ role: 'user', content: prompt });

	const res = await c.chat.completions.create({
		model: MODEL,
		messages,
		temperature,
		max_tokens: maxTokens,
	});

	return res.choices[0].message.content;
}

export async function completeJSON(prompt, schema, { system = '', temperature = 0.2 } = {}) {
	const c = getClient();
	const messages = [];
	if (system) messages.push({ role: 'system', content: system });
	messages.push({ role: 'user', content: prompt });

	const res = await c.chat.completions.create({
		model: MODEL,
		messages,
		temperature,
		response_format: { type: 'json_object' },
	});

	return JSON.parse(res.choices[0].message.content);
}

export default { complete, completeJSON };
