import { imageService } from '../../shared/services/imageService.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import ApiError from '../../shared/utils/ApiError.js';
import { logger } from '../../shared/logger.js';

// Upload single image
export const uploadSingleImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'No image file provided');
  }

  const { folder = 'general' } = req.body;
  
  const imageData = await imageService.saveImage(req.file, folder);
  const imageUrl = imageService.getImageUrl(imageData.path, req);

  res.status(201).json({
    success: true,
    message: 'Image uploaded successfully',
    data: {
      image: {
        ...imageData,
        url: imageUrl
      }
    }
  });
});

// Upload multiple images
export const uploadMultipleImages = asyncHandler(async (req, res) => {
  if (!req.files || req.files.length === 0) {
    throw new ApiError(400, 'No image files provided');
  }

  const { folder = 'general' } = req.body;
  
  const imagesData = await imageService.saveMultipleImages(req.files, folder);
  const imagesWithUrls = imagesData.map(image => ({
    ...image,
    url: imageService.getImageUrl(image.path, req)
  }));

  res.status(201).json({
    success: true,
    message: `${imagesData.length} images uploaded successfully`,
    data: {
      images: imagesWithUrls
    }
  });
});

// Upload wine images specifically
export const uploadWineImages = asyncHandler(async (req, res) => {
  if (!req.files || req.files.length === 0) {
    throw new ApiError(400, 'No wine images provided');
  }

  const imagesData = await imageService.saveMultipleImages(req.files, 'wines');
  const imagesWithUrls = imagesData.map(image => ({
    ...image,
    url: imageService.getImageUrl(image.path, req)
  }));

  res.status(201).json({
    success: true,
    message: `${imagesData.length} wine images uploaded successfully`,
    data: {
      images: imagesWithUrls
    }
  });
});

// Delete image
export const deleteImage = asyncHandler(async (req, res) => {
  const { imagePath } = req.body;

  if (!imagePath) {
    throw new ApiError(400, 'Image path is required');
  }

  await imageService.deleteImage(imagePath);

  res.status(200).json({
    success: true,
    message: 'Image deleted successfully'
  });
});

// Delete multiple images
export const deleteMultipleImages = asyncHandler(async (req, res) => {
  const { imagePaths } = req.body;

  if (!Array.isArray(imagePaths) || imagePaths.length === 0) {
    throw new ApiError(400, 'Array of image paths is required');
  }

  await imageService.deleteMultipleImages(imagePaths);

  res.status(200).json({
    success: true,
    message: `${imagePaths.length} images deleted successfully`
  });
});