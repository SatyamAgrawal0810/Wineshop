import { uploadMiddleware } from '../utils/multer.js';
import ApiError from '../utils/ApiError.js';
import { logger } from '../logger.js';
import path from 'path';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const imageService = {
  // Save uploaded image to uploads directory
  async saveImage(file, folder = 'wines') {
    try {       
      // Create uploads directory if it doesn't exist
      const uploadsDir = path.join(__dirname, '../../uploads', folder);
      await fs.mkdir(uploadsDir, { recursive: true });

      // Generate unique filename
      const timestamp = Date.now();
      const randomString = Math.random().toString(36).substring(2, 15);
      const extension = path.extname(file.originalname);
      const filename = `${folder}_${timestamp}_${randomString}${extension}`;
      const filepath = path.join(uploadsDir, filename);

      // Save file
      await fs.writeFile(filepath, file.buffer);

      // Return relative path for storage in database
      const relativePath = `/uploads/${folder}/${filename}`;
      
      logger.info(`Image saved: ${relativePath}`);
      
      return {
        filename,
        originalName: file.originalname,
        path: relativePath,
        size: file.size,
        mimetype: file.mimetype
      };
    } catch (error) {
      logger.error('Error saving image:', error);
      throw new ApiError(500, `Failed to save image: ${error.message}`);
    }
  },

  // Save multiple images
  async saveMultipleImages(files, folder = 'wines') {
    try {
      const savedImages = [];
      
      for (const file of files) {
        const imageData = await this.saveImage(file, folder);
        savedImages.push(imageData);
      }
      
      return savedImages;
    } catch (error) {
      logger.error('Error saving multiple images:', error);
      throw new ApiError(500, `Failed to save images: ${error.message}`);
    }
  },

  // Delete image file
  async deleteImage(imagePath) {
    try {
      if (!imagePath) return;
      
      // Convert relative path to absolute path
      const absolutePath = path.join(__dirname, '../..', imagePath);
      
      // Check if file exists and delete
      try {
        await fs.access(absolutePath);
        await fs.unlink(absolutePath);
        logger.info(`Image deleted: ${imagePath}`);
      } catch (error) {
        // File doesn't exist, no need to throw error
        logger.warn(`Image not found for deletion: ${imagePath}`);
      }
    } catch (error) {
      logger.error('Error deleting image:', error);
      // Don't throw error for deletion failures
    }
  },

  // Delete multiple images
  async deleteMultipleImages(imagePaths) {
    if (!Array.isArray(imagePaths)) return;
    
    const deletionPromises = imagePaths.map(path => this.deleteImage(path));
    await Promise.all(deletionPromises);
  },

  // Validate image upload
  validateImageUpload(req, res, next) {
    uploadMiddleware.array('images', 10)(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(new ApiError(400, 'File size too large. Maximum 5MB per image'));
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
          return next(new ApiError(400, 'Too many files. Maximum 10 images allowed'));
        }
        if (err.message.includes('Only jpg, png and webp')) {
          return next(new ApiError(400, 'Invalid file type. Only JPG, PNG and WebP images are allowed'));
        }
        return next(new ApiError(400, err.message));
      }
      next();
    });
  },

  // Validate single image upload
  validateSingleImageUpload(req, res, next) {
    uploadMiddleware.single('image')(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(new ApiError(400, 'File size too large. Maximum 5MB'));
        }
        if (err.message.includes('Only jpg, png and webp')) {
          return next(new ApiError(400, 'Invalid file type. Only JPG, PNG and WebP images are allowed'));
        }
        return next(new ApiError(400, err.message));
      }
      next();
    });
  },

  // Get image URL for response
  getImageUrl(imagePath, req) {
    if (!imagePath) return null;
    
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    return `${baseUrl}${imagePath}`;
  },

  // Get multiple image URLs
  getImageUrls(imagePaths, req) {
    if (!Array.isArray(imagePaths)) return [];
    
    return imagePaths.map(path => this.getImageUrl(path, req)).filter(Boolean);
  }
};