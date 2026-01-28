import express from 'express';
import categoryController from './categoryController.js';
import { authenticated } from '../../middlewares/authentication.js';
import { authorize } from '../../middlewares/authorize.js';

const router = express.Router();

// Public routes (no authentication required)
router.get('/', categoryController.getAllCategories);
router.get('/tree', categoryController.getCategoryTree);
router.get('/:id', categoryController.getCategoryById);
router.get('/:id/subcategories', categoryController.getSubcategories);

// Admin routes (authentication required)
router.post('/', authenticated, authorize('admin'), categoryController.createCategory);
router.put('/:id', authenticated, authorize('admin'), categoryController.updateCategory);
router.delete('/:id', authenticated, authorize('admin'), categoryController.deleteCategory);
router.patch('/order', authenticated, authorize('admin'), categoryController.updateCategoryOrder);

export default router;