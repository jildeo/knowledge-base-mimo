import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import db from './connection.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.join(__dirname, 'schema.sql');
const schema = fs.readFileSync(schemaPath, 'utf-8');

db.exec(schema);

// Migrations for existing databases
try {
	db.prepare('ALTER TABLE documents ADD COLUMN review_payload TEXT DEFAULT NULL').run();
} catch {
	// Column already exists
}

export default db;
