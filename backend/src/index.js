import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { errorHandler } from './middleware/error-handler.js';
import './db/migrate.js';

import documentsRouter from './routes/documents.js';
import chunksRouter from './routes/chunks.js';
import conceptsRouter from './routes/concepts.js';
import categoriesRouter from './routes/categories.js';
import relationsRouter from './routes/relations.js';
import analysesRouter from './routes/analyses.js';
import searchRouter from './routes/search.js';
import graphRouter from './routes/graph.js';
import chatRouter from './routes/chat.js';
import dashboardRouter from './routes/dashboard.js';
import operationsRouter from './routes/operations.js';

const app = express();
const PORT = process.env.PORT || 5471;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use('/api/documents', documentsRouter);
app.use('/api/chunks', chunksRouter);
app.use('/api/concepts', conceptsRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/relations', relationsRouter);
app.use('/api/analyses', analysesRouter);
app.use('/api/search', searchRouter);
app.use('/api/graph', graphRouter);
app.use('/api/chat', chatRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/operations', operationsRouter);

app.get('/api/health', (req, res) => {
	res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use(errorHandler);

app.listen(PORT, () => {
	console.log(`Backend running on http://localhost:${PORT}`);
});
