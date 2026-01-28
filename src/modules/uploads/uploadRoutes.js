import express from 'express';
import {
  uploadSingleImage,
  uploadMultipleImages,
  uploadWineImages,
  deleteImage,
  deleteMultipleImages,
  getImageKitAuth,
  getImageDetails,
  generateImageUrls,
  uploadImagesMiddleware,
  uploadSingleImageMiddleware
} from './imageController.js';
import { authenticated } from '../../middlewares/authentication.js';
import { authorize } from '../../middlewares/authorize.js';

const router = express.Router();

// Public routes
router.get('/auth', getImageKitAuth);                                    // Get ImageKit auth parameters for frontend

// Admin routes (authentication required)
router.post('/single', 
  authenticated, 
  authorize(['admin', 'super_admin']), 
  uploadSingleImageMiddleware, 
  uploadSingleImage
);                                                                       // Upload single image

router.post('/multiple', 
  authenticated, 
  authorize(['admin', 'super_admin']), 
  uploadImagesMiddleware, 
  uploadMultipleImages
);                                                                       // Upload multiple images

router.post('/wines', 
  authenticated, 
  authorize(['admin', 'super_admin']), 
  uploadImagesMiddleware, 
  uploadWineImages
);                                                                       // Upload wine images

router.delete('/single', 
  authenticated, 
  authorize(['admin', 'super_admin']), 
  deleteImage
);                                                                       // Delete single image

router.delete('/multiple', 
  authenticated, 
  authorize(['admin', 'super_admin']), 
  deleteMultipleImages
);                                                                       // Delete multiple images

router.get('/details/:fileId', 
  authenticated, 
  authorize(['admin', 'super_admin']), 
  getImageDetails
);                                                                       // Get image details

router.post('/generate-urls', 
  authenticated, 
  authorize(['admin', 'super_admin']), 
  generateImageUrls
);                                                                       // Generate transformed URLs

export default router;