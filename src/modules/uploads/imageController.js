import { imagekitService } from '../../shared/services/imagekitService.js';
import { uploadMiddleware } from '../../shared/utils/multer.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import ApiError from '../../shared/utils/ApiError.js';

// Middleware to handle multiple image uploads
export const uploadImagesMiddleware = (req, res, next) => {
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
};

// Middleware to handle single image upload
export const uploadSingleImageMiddleware = (req, res, next) => {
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
};

// Upload single image to ImageKit
export const uploadSingleImage = asyncHandler(async (req, res) => {
  // Validate ImageKit configuration
  imagekitService.validateConfig();

  if (!req.file) {
    throw new ApiError(400, 'No image file provided');
  }

  const { folder = 'general', tags } = req.body;
  
  const options = {
    folder,
    tags: tags ? tags.split(',').map(tag => tag.trim()) : []
  };

  const imageData = await imagekitService.uploadImage(req.file, options);

  res.status(201).json({
    success: true,
    message: 'Image uploaded successfully',
    data: {
      image: imageData
    }
  });
});

// Upload multiple images to ImageKit
export const uploadMultipleImages = asyncHandler(async (req, res) => {
  // Validate ImageKit configuration
  imagekitService.validateConfig();

  if (!req.files || req.files.length === 0) {
    throw new ApiError(400, 'No image files provided');
  }

  const { folder = 'general', tags } = req.body;
  
  const options = {
    folder,
    tags: tags ? tags.split(',').map(tag => tag.trim()) : []
  };

  const imagesData = await imagekitService.uploadMultipleImages(req.files, options);

  res.status(201).json({
    success: true,
    message: `${imagesData.length} images uploaded successfully`,
    data: {
      images: imagesData
    }
  });
});

// Upload wine images specifically
export const uploadWineImages = asyncHandler(async (req, res) => {
  // Validate ImageKit configuration
  imagekitService.validateConfig();

  if (!req.files || req.files.length === 0) {
    throw new ApiError(400, 'No wine images provided');
  }

  const { wineName, wineId, category } = req.body;

  const wineData = {
    wineName,
    wineId,
    category
  };

  const imagesData = await imagekitService.uploadWineImages(req.files, wineData);

  res.status(201).json({
    success: true,
    message: `${imagesData.length} wine images uploaded successfully`,
    data: {
      images: imagesData
    }
  });
});

// Delete image from ImageKit
export const deleteImage = asyncHandler(async (req, res) => {
  const { fileId } = req.body;

  if (!fileId) {
    throw new ApiError(400, 'File ID is required');
  }

  await imagekitService.deleteImage(fileId);

  res.status(200).json({
    success: true,
    message: 'Image deleted successfully'
  });
});

// Delete multiple images from ImageKit
export const deleteMultipleImages = asyncHandler(async (req, res) => {
  const { fileIds } = req.body;

  if (!Array.isArray(fileIds) || fileIds.length === 0) {
    throw new ApiError(400, 'Array of file IDs is required');
  }

  await imagekitService.deleteMultipleImages(fileIds);

  res.status(200).json({
    success: true,
    message: `${fileIds.length} images deleted successfully`
  });
});

// Get ImageKit authentication parameters for frontend
export const getImageKitAuth = asyncHandler(async (req, res) => {
  // Validate ImageKit configuration
  imagekitService.validateConfig();

  const authParams = imagekitService.getAuthenticationParameters();

  res.status(200).json({
    success: true,
    message: 'ImageKit authentication parameters retrieved',
    data: authParams
  });
});

// Get image details
export const getImageDetails = asyncHandler(async (req, res) => {
  const { fileId } = req.params;

  if (!fileId) {
    throw new ApiError(400, 'File ID is required');
  }

  const imageDetails = await imagekitService.getImageDetails(fileId);

  res.status(200).json({
    success: true,
    message: 'Image details retrieved successfully',
    data: {
      image: imageDetails
    }
  });
});

// Generate transformed image URLs
export const generateImageUrls = asyncHandler(async (req, res) => {
  const { images, transformations } = req.body;

  if (!Array.isArray(images) || images.length === 0) {
    throw new ApiError(400, 'Array of image paths is required');
  }

  const transformedUrls = imagekitService.generateImageUrls(images, transformations || {});

  res.status(200).json({
    success: true,
    message: 'Transformed URLs generated successfully',
    data: {
      urls: transformedUrls
    }
  });
});