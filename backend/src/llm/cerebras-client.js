import Cerebras from '@cerebras/cerebras_cloud_sdk';

const client = new Cerebras({
	apiKey: process.env.CEREBRAS_API_KEY,
});

const MODEL = process.env.CEREBRAS_MODEL || 'gpt-oss-120b';

export async function complete(prompt, { system = '', temperature = 0.3, maxTokens = 4096 } = {}) {
	const messages = [];
	if (system) messages.push({ role: 'system', content: system });
	messages.push({ role: 'user', content: prompt });

	const res = await client.chat.completions.create({
		model: MODEL,
		messages,
		temperature,
		max_tokens: maxTokens,
	});

	return res.choices[0].message.content;
}

export async function completeJSON(prompt, schema, { system = '', temperature = 0.2 } = {}) {
	const messages = [];
	if (system) messages.push({ role: 'system', content: system });
	messages.push({ role: 'user', content: prompt });

	const res = await client.chat.completions.create({
		model: MODEL,
		messages,
		temperature,
		response_format: { type: 'json_object' },
	});

	return JSON.parse(res.choices[0].message.content);
}

export default { complete, completeJSON };
