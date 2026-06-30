import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import XLSX from 'xlsx';
import { parse } from 'csv-parse/sync';
import db from '../db/connection.js';

const CHUNK_SIZE = 3000;
const CHUNK_OVERLAP = 300;

const FILE_TYPES = {
	'.pdf': 'pdf',
	'.md': 'markdown',
	'.txt': 'text',
	'.csv': 'csv',
	'.xlsx': 'excel',
	'.xls': 'excel',
	'.docx': 'word',
	'.doc': 'word',
	'.drawio': 'diagram',
	'.svg': 'diagram',
	'.xml': 'diagram',
	'.excalidraw': 'excalidraw',
};

export async function uploadDocument(file) {
	const ext = path.extname(file.originalname).toLowerCase();
	const fileType = FILE_TYPES[ext] || 'text';

	const stmt = db.prepare(`
		INSERT INTO documents (filename, file_type, file_size, status)
		VALUES (?, ?, ?, 'pending')
	`);

	const info = stmt.run(file.originalname, fileType, file.size);
	const docId = info.lastInsertRowid;

	try {
		await extractAndChunk(docId, file.buffer, fileType, ext);
	} catch (err) {
		db.prepare('UPDATE documents SET status = ?, error_message = ? WHERE id = ?')
			.run('error', err.message, docId);
	}

	return getDocument(docId);
}

async function extractAndChunk(docId, buffer, fileType, ext) {
	db.prepare('UPDATE documents SET status = ? WHERE id = ?').run('extracting', docId);

	let rawText = '';
	let pageCount = null;

	switch (fileType) {
		case 'pdf': {
			const data = await pdfParse(buffer);
			rawText = data.text;
			pageCount = data.numpages;
			break;
		}
		case 'word': {
			const result = await mammoth.extractRawText({ buffer });
			rawText = result.value;
			break;
		}
		case 'excel': {
			rawText = extractExcel(buffer);
			break;
		}
		case 'csv': {
			rawText = extractCSV(buffer);
			break;
		}
		case 'diagram': {
			rawText = extractDiagram(buffer, ext);
			break;
		}
		case 'excalidraw': {
			rawText = extractExcalidraw(buffer);
			break;
		}
		default:
			rawText = buffer.toString('utf-8');
	}

	const wordCount = rawText.split(/\s+/).filter(Boolean).length;
	const charCount = rawText.length;

	db.prepare(`
		UPDATE documents
		SET raw_text = ?, char_count = ?, word_count = ?, page_count = ?,
		    status = 'extracting', updated_at = datetime('now')
		WHERE id = ?
	`).run(rawText, charCount, wordCount, pageCount, docId);

	const chunks = chunkText(rawText);

	const insertChunk = db.prepare(`
		INSERT INTO chunks (document_id, chunk_index, start_offset, end_offset, char_count, content)
		VALUES (?, ?, ?, ?, ?, ?)
	`);

	const insertMany = db.transaction((items) => {
		for (const item of items) {
			insertChunk.run(...item);
		}
	});

	const chunkRows = chunks.map((chunk, i) => [
		docId,
		i,
		chunk.start,
		chunk.end,
		chunk.text.length,
		chunk.text,
	]);

	insertMany(chunkRows);

	db.prepare('UPDATE documents SET status = ? WHERE id = ?').run('analyzing', docId);

	return chunks;
}

function extractExcel(buffer) {
	const workbook = XLSX.read(buffer, { type: 'buffer' });
	const parts = [];

	for (const sheetName of workbook.SheetNames) {
		const sheet = workbook.Sheets[sheetName];
		const data = XLSX.utils.sheet_to_csv(sheet);
		if (data.trim()) {
			parts.push(`Sheet: ${sheetName}\n${data}`);
		}
	}

	return parts.join('\n\n');
}

function extractCSV(buffer) {
	const text = buffer.toString('utf-8');
	const records = parse(text, { columns: true, skip_empty_lines: true, relax_column_count: true });

	const parts = [];
	for (const record of records) {
		const entries = Object.entries(record)
			.filter(([, v]) => v !== undefined && v !== '')
			.map(([k, v]) => `${k}: ${v}`);
		if (entries.length) {
			parts.push(entries.join(', '));
		}
	}

	return parts.join('\n');
}

function extractDiagram(buffer, ext) {
	const text = buffer.toString('utf-8');

	if (ext === '.svg') {
		return extractSvgText(text);
	}

	if (ext === '.drawio' || ext === '.xml') {
		return extractDrawioText(text);
	}

	return text;
}

function extractSvgText(xml) {
	const labels = [];
	const textRegex = /<(?:text|tspan)[^>]*>([^<]+)<\/(?:text|tspan)>/gi;
	let match;
	while ((match = textRegex.exec(xml)) !== null) {
		const t = match[1].trim();
		if (t) labels.push(t);
	}
	return labels.length ? labels.join('\n') : xml;
}

function extractDrawioText(xml) {
	const labels = [];
	const labelRegex = /label="([^"]+)"/gi;
	let match;
	while ((match = labelRegex.exec(xml)) !== null) {
		const t = match[1].trim();
		if (t && !t.startsWith('shape=') && !t.startsWith('points=')) {
			labels.push(t);
		}
	}
	return labels.length ? labels.join('\n') : xml;
}

function extractExcalidraw(buffer) {
	try {
		const json = JSON.parse(buffer.toString('utf-8'));
		const parts = [];

		if (json.appState?.name) {
			parts.push(`Title: ${json.appState.name}`);
		}

		for (const el of json.elements || []) {
			if (el.type === 'text' && el.text) {
				parts.push(el.text);
			} else if (el.type === 'rectangle' && el.label?.text) {
				parts.push(el.label.text);
			} else if (el.type === 'ellipse' && el.label?.text) {
				parts.push(el.label.text);
			} else if (el.type === 'diamond' && el.label?.text) {
				parts.push(el.label.text);
			} else if (el.type === 'arrow' && el.label?.text) {
				parts.push(`Arrow: ${el.label.text}`);
			} else if (el.type === 'line' && el.label?.text) {
				parts.push(`Line: ${el.label.text}`);
			}
		}

		return parts.length ? parts.join('\n') : JSON.stringify(json);
	} catch {
		return buffer.toString('utf-8');
	}
}

function chunkText(text) {
	const chunks = [];
	const paragraphs = text.split(/\n\s*\n/);
	let currentChunk = '';
	let startOffset = 0;

	for (const para of paragraphs) {
		if (para.trim().length === 0) continue;

		if (currentChunk.length + para.length > CHUNK_SIZE && currentChunk.length > 0) {
			chunks.push({
				text: currentChunk.trim(),
				start: startOffset,
				end: startOffset + currentChunk.length,
			});
			const overlap = currentChunk.slice(-CHUNK_OVERLAP);
			startOffset = startOffset + currentChunk.length - overlap.length;
			currentChunk = overlap + '\n\n' + para;
		} else {
			if (currentChunk.length > 0) {
				currentChunk += '\n\n' + para;
			} else {
				startOffset = text.indexOf(para);
				currentChunk = para;
			}
		}
	}

	if (currentChunk.trim().length > 0) {
		chunks.push({
			text: currentChunk.trim(),
			start: startOffset,
			end: startOffset + currentChunk.length,
		});
	}

	return chunks;
}

export function getDocument(id) {
	return db.prepare('SELECT * FROM documents WHERE id = ?').get(id);
}

export function getDocuments({ status, category, page = 1, limit = 20 } = {}) {
	let query = 'SELECT d.* FROM documents d';
	const params = [];
	const conditions = [];

	if (category) {
		query += ' JOIN document_categories dc ON d.id = dc.document_id';
		conditions.push('dc.category_id = ?');
		params.push(category);
	}

	if (status) {
		conditions.push('d.status = ?');
		params.push(status);
	}

	if (conditions.length) {
		query += ' WHERE ' + conditions.join(' AND ');
	}

	query += ' ORDER BY d.created_at DESC';
	query += ` LIMIT ? OFFSET ?`;
	params.push(limit, (page - 1) * limit);

	return db.prepare(query).all(...params);
}

export function deleteDocument(id) {
	const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(id);
	if (!doc) return null;

	db.prepare('DELETE FROM documents WHERE id = ?').run(id);
	return doc;
}

export function getChunks(documentId) {
	return db.prepare('SELECT * FROM chunks WHERE document_id = ? ORDER BY chunk_index')
		.all(documentId);
}

export function getChunk(id) {
	return db.prepare('SELECT * FROM chunks WHERE id = ?').get(id);
}

export function getDocumentCount() {
	return db.prepare('SELECT COUNT(*) as count FROM documents').get().count;
}
