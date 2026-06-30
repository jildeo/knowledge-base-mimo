export const ENTITY_EXTRACTION = `Given the following text, extract all important entities and concepts.
Focus on: topics, people, organizations, tools, frameworks, techniques, and key terms.
Return as JSON: { "concepts": [{ "name": "...", "type": "topic|entity|technique|tool|framework", "description": "..." }] }
Limit to the 10 most important concepts.`;

export const CLASSIFICATION = (categories) => `Classify the following text into one or more of these categories:
${categories.map((c) => `- ${c.name}: ${c.description || ''}`).join('\n')}

Return as JSON: { "classifications": [{ "category": "...", "confidence": 0.0-1.0 }] }
Only include categories with confidence > 0.3.`;

export const SUMMARIZE = `Summarize the following text in 2-3 concise sentences.
Focus on the key points and main ideas.
Return as JSON: { "summary": "..." }`;

export const RELATION_EXTRACTION = (conceptNames) => `Given these concepts: ${conceptNames.join(', ')}

Identify relationships between them based on the source text.
Return as JSON: {
  "relations": [{
    "source": "...",
    "target": "...",
    "type": "related_to|depends_on|contradicts|supports|is_part_of",
    "strength": 0.0-1.0,
    "description": "..."
  }]
}
Only include meaningful relationships with strength > 0.3.`;

export const CHAT_SYSTEM = `You are a helpful assistant answering questions about a knowledge base.
Use the provided context to answer questions. If the context doesn't contain enough information, say so.
Be concise and cite your sources when possible.`;

export const CHAT_CONTEXT = (chunks) => `Context from the knowledge base:
${chunks.map((c, i) => `[${i + 1}] ${c.content}`).join('\n\n')}`;
