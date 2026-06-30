import { pipeline } from '@huggingface/transformers';

let embedder = null;

async function getEmbedder() {
	if (!embedder) {
		embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
	}
	return embedder;
}

export async function embed(text) {
	const pipe = await getEmbedder();
	const output = await pipe(text, { pooling: 'mean', normalize: true });
	return Array.from(output.data);
}

export async function embedBatch(texts) {
	const pipe = await getEmbedder();
	const results = [];
	for (const text of texts) {
		const output = await pipe(text, { pooling: 'mean', normalize: true });
		results.push(Array.from(output.data));
	}
	return results;
}

export function cosineSimilarity(a, b) {
	let dot = 0;
	let normA = 0;
	let normB = 0;
	for (let i = 0; i < a.length; i++) {
		dot += a[i] * b[i];
		normA += a[i] * a[i];
		normB += b[i] * b[i];
	}
	return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function serializeEmbedding(vec) {
	return Buffer.from(new Float32Array(vec).buffer);
}

export function deserializeEmbedding(buf) {
	if (!buf) return null;
	return Array.from(new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4));
}
