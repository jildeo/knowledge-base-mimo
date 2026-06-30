import { Router } from 'express';
import { getCategories, getCategory, createCategory, updateCategory, deleteCategory } from '../services/category-service.js';

const router = Router();

router.get('/', (req, res) => {
	const categories = getCategories();
	res.json({ categories });
});

router.get('/:id', (req, res) => {
	const cat = getCategory(Number(req.params.id));
	if (!cat) return res.status(404).json({ error: 'Category not found' });
	res.json(cat);
});

router.post('/', (req, res) => {
	const cat = createCategory(req.body);
	res.status(201).json(cat);
});

router.patch('/:id', (req, res) => {
	const cat = updateCategory(Number(req.params.id), req.body);
	if (!cat) return res.status(404).json({ error: 'Category not found' });
	res.json(cat);
});

router.delete('/:id', (req, res) => {
	const cat = deleteCategory(Number(req.params.id));
	if (!cat) return res.status(404).json({ error: 'Category not found' });
	res.json({ deleted: true });
});

export default router;
