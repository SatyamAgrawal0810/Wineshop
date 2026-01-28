import ImageKit from 'imagekit';
import { env } from '../../config/env.js';
import ApiError from '../utils/ApiError.js';
import { logger } from '../logger.js';

// Initialize ImageKit only when configuration is available
let imagekit = null;

const initializeImageKit = () => {
  if (!imagekit && env.IMAGEKIT_PUBLIC_KEY && env.IMAGEKIT_PRIVATE_KEY && env.IMAGEKIT_URL_ENDPOINT) {
    imagekit = new ImageKit({
      publicKey: env.IMAGEKIT_PUBLIC_KEY,
      privateKey: env.IMAGEKIT_PRIVATE_KEY,
      urlEndpoint: env.IMAGEKIT_URL_ENDPOINT
    });
  }
  return imagekit;
};

export const imagekitService = {
  // Upload single image to ImageKit
  async uploadImage(file, options = {}) {
    try {
      const kit = initializeImageKit();
      if (!kit) {
        throw new ApiError(500, 'ImageKit is not configured');
      }

      const {
        folder = 'wines',
        fileName = null,
        tags = [],
        transformation = {}
      } = options;

      // Generate filename if not provided
      const timestamp = Date.now();
      const randomString = Math.random().toString(36).substring(2, 15);
      const extension = file.originalname.split('.').pop();
      const finalFileName = fileName || `${folder}_${timestamp}_${randomString}.${extension}`;

      const uploadOptions = {
        file: file.buffer,
        fileName: finalFileName,
        folder: `winestitute/${folder}`,
        tags: tags.length > 0 ? tags : [folder, 'winestitute'],
        useUniqueFileName: true,
        responseFields: ['url', 'thumbnailUrl', 'filePath', 'fileId', 'name', 'size']
      };

      // Add transformation if provided
      if (Object.keys(transformation).length > 0) {
        uploadOptions.transformation = transformation;
      }

      const result = await kit.upload(uploadOptions);

      logger.info(`Image uploaded to ImageKit: ${result.fileId}`);

      return {
        fileId: result.fileId,
        fileName: result.name,
        originalName: file.originalname,
        url: result.url,
        thumbnailUrl: result.thumbnailUrl,
        filePath: result.filePath,
        size: result.size,
        mimetype: file.mimetype,
        folder: folder
      };
    } catch (error) {
      logger.error('Error uploading image to ImageKit:', error);
      throw new ApiError(500, `Image upload failed: ${error.message}`);
    }
  },

  // Upload multiple images
  async uploadMultipleImages(files, options = {}) {
    try {
      const uploadPromises = files.map(file => this.uploadImage(file, options));
      const results = await Promise.all(uploadPromises);
      
      logger.info(`${results.length} images uploaded to ImageKit`);
      return results;
    } catch (error) {
      logger.error('Error uploading multiple images to ImageKit:', error);
      throw new ApiError(500, `Multiple image upload failed: ${error.message}`);
    }
  },

  // Upload wine images with specific transformations
  async uploadWineImages(files, wineData = {}) {
    try {
      const { wineName, wineId, category } = wineData;
      const tags = ['wine', 'product', 'winestitute'];
      
      if (category) tags.push(category);
      if (wineName) tags.push(wineName.toLowerCase().replace(/\s+/g, '-'));

      // Define transformations for wine images
      const transformation = {
        pre: 'l-text,i-Winestitute,fs-16,l-end', // Add watermark
        post: [
          {
            type: 'transformation',
            value: 'w-800,h-600,c-maintain_ratio'
          }
        ]
      };

      const options = {
        folder: 'wines',
        tags,
        transformation
      };

      const results = await this.uploadMultipleImages(files, options);
      return results;
    } catch (error) {
      logger.error('Error uploading wine images:', error);
      throw new ApiError(500, `Wine image upload failed: ${error.message}`);
    }
  },

  // Delete image from ImageKit
  async deleteImage(fileId) {
    try {
      if (!fileId) {
        logger.warn('No fileId provided for deletion');
        return;
      }

      const kit = initializeImageKit();
      if (!kit) {
        logger.warn('ImageKit not configured, skipping deletion');
        return;
      }

      await kit.deleteFile(fileId);
      logger.info(`Image deleted from ImageKit: ${fileId}`);
    } catch (error) {
      logger.error('Error deleting image from ImageKit:', error);
      // Don't throw error for deletion failures
    }
  },

  // Delete multiple images
  async deleteMultipleImages(fileIds) {
    try {
      if (!Array.isArray(fileIds) || fileIds.length === 0) return;
      
      const deletePromises = fileIds.map(fileId => this.deleteImage(fileId));
      await Promise.all(deletePromises);
      
      logger.info(`${fileIds.length} images deleted from ImageKit`);
    } catch (error) {
      logger.error('Error deleting multiple images from ImageKit:', error);
    }
  },

  // Get image details
  async getImageDetails(fileId) {
    try {
      const kit = initializeImageKit();
      if (!kit) {
        throw new ApiError(500, 'ImageKit is not configured');
      }

      const details = await kit.getFileDetails(fileId);
      return details;
    } catch (error) {
      logger.error('Error getting image details from ImageKit:', error);
      throw new ApiError(500, `Failed to get image details: ${error.message}`);
    }
  },

  // Generate transformed image URL
  generateImageUrl(filePath, transformations = {}) {
    try {
      const kit = initializeImageKit();
      if (!kit) {
        return null;
      }

      const url = kit.url({
        path: filePath,
        transformation: [transformations]
      });
      return url;
    } catch (error) {
      logger.error('Error generating ImageKit URL:', error);
      return null;
    }
  },

  // Generate multiple image URLs with transformations
  generateImageUrls(imagePaths, transformations = {}) {
    if (!Array.isArray(imagePaths)) return [];
    
    return imagePaths.map(path => {
      if (typeof path === 'string') {
        return this.generateImageUrl(path, transformations);
      } else if (path && path.filePath) {
        return this.generateImageUrl(path.filePath, transformations);
      }
      return null;
    }).filter(Boolean);
  },

  // Generate thumbnail URLs
  generateThumbnailUrls(images, size = { width: 300, height: 300 }) {
    const transformations = {
      width: size.width,
      height: size.height,
      crop: 'maintain_ratio'
    };

    return this.generateImageUrls(images, transformations);
  },

  // Get authentication parameters for frontend
  getAuthenticationParameters() {
    try {
      const kit = initializeImageKit();
      if (!kit) {
        throw new ApiError(500, 'ImageKit is not configured');
      }

      const token = kit.getAuthenticationParameters();
      return token;
    } catch (error) {
      logger.error('Error generating ImageKit auth parameters:', error);
      throw new ApiError(500, 'Failed to generate authentication parameters');
    }
  },

  // Validate ImageKit configuration
  validateConfig() {
    if (!env.IMAGEKIT_PUBLIC_KEY || !env.IMAGEKIT_PRIVATE_KEY || !env.IMAGEKIT_URL_ENDPOINT) {
      throw new ApiError(500, 'ImageKit configuration is incomplete. Please check your environment variables.');
    }
    return true;
  }
};