import express from 'express';
import wineController from './wineController.js';
import { authenticated } from '../../middlewares/authentication.js';
import { authorize } from '../../middlewares/authorize.js';
// import { uploadImagesMiddleware } from '../uploads/imageController.js';
// 
const router = express.Router();

// Public routes (no authentication required)
router.get('/', wineController.getAllWines);
router.get('/featured', wineController.getFeaturedWines);
router.get('/bestsellers', wineController.getBestsellerWines);
router.get('/new-arrivals', wineController.getNewArrivalWines);
router.get('/on-sale', wineController.getSaleWines);
router.get('/:id', wineController.getWineById);

// Admin routes (authentication required)
router.post('/', authenticated, authorize('admin'), wineController.createWine);
router.post('/with-images', authenticated, authorize('admin'), wineController.createWineWithImages);
router.put('/:id', authenticated, authorize('admin'), wineController.updateWine);
router.post('/:id/images', authenticated, authorize('admin'), wineController.addWineImages);
router.delete('/:id/images', authenticated, authorize('admin'), wineController.removeWineImage);
router.delete('/:id', authenticated, authorize('admin'), wineController.deleteWine);
router.patch('/:id/stock', authenticated, authorize('admin'), wineController.updateStock);
router.get('/admin/stats', authenticated, authorize('admin'), wineController.getWineStats);

export default router;