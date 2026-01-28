import express from 'express';
import authController from './authController.js';
import { authenticated } from '../../middlewares/authentication.js';
import { authorize } from '../../middlewares/authorize.js';

const router = express.Router();

// Public routes (no authentication required)
router.post('/login', authController.login);

// Protected routes (authentication required)
router.post('/logout', authenticated, authController.logout);
router.get('/profile', authenticated, authController.getProfile);
router.put('/profile', authenticated, authController.updateProfile);
router.patch('/change-password', authenticated, authController.changePassword);

export default router;