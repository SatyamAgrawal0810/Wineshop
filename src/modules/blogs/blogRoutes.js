import express from 'express';
import * as blogController from './blogController.js';
import { authenticated } from '../../middlewares/authentication.js';
import { authorize } from '../../middlewares/authorize.js';


const router = express.Router();

// Public routes
router.get('/', blogController.getAllBlogs);
router.get('/:slug', blogController.getBlogBySlug);
router.post('/:id/like', blogController.likeBlog);

// Admin routes
router.post('/', authenticated, authorize('admin'), blogController.createBlog);
router.put('/:id', authenticated, authorize('admin'), blogController.updateBlog);
router.delete('/:id', authenticated, authorize('admin'), blogController.deleteBlog);
router.get('/admin/stats', authenticated, authorize('admin'), blogController.getBlogStats);

export default router;
