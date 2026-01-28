import wineService from './wineService.js';
import { imagekitService } from '../../shared/services/imagekitService.js';
import { logger } from '../../shared/logger.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import ApiError from '../../shared/utils/ApiError.js';

class WineController {
  // Get all wines with filters
  getAllWines = asyncHandler(async (req, res) => {
    const result = await wineService.getAllWines(req.query);
    
    res.status(200).json({
      success: true,
      message: 'Wines fetched successfully',
      data: result
    });
  });

  // Get wine by ID or slug
  getWineById = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const wine = await wineService.getWineById(id);
    
    if (!wine) {
      throw new ApiError(404, 'Wine not found');
    }
    
    res.status(200).json({
      success: true,
      message: 'Wine fetched successfully',
      data: wine
    });
  });

  // Create new wine (Admin only)
  createWine = asyncHandler(async (req, res) => {
    const wine = await wineService.createWine(req.body);
    
    logger.info(`Wine created: ${wine.name} by admin: ${req.user.email}`);
    
    res.status(201).json({
      success: true,
      message: 'Wine created successfully',
      data: wine
    });
  });

  // Create wine with image upload (Admin only)
  createWineWithImages = asyncHandler(async (req, res) => {
    // Handle image uploads first if provided
    let imageData = [];
    if (req.files && req.files.length > 0) {
      const wineData = {
        wineName: req.body.name,
        category: req.body.category
      };
      
      imageData = await imagekitService.uploadWineImages(req.files, wineData);
    }

    // Prepare wine data with images
    const wineDataWithImages = {
      ...req.body,
      images: imageData.map((img, index) => ({
        fileId: img.fileId,
        fileName: img.fileName,
        url: img.url,
        thumbnailUrl: img.thumbnailUrl,
        filePath: img.filePath,
        size: img.size,
        alt: req.body.name,
        isPrimary: index === 0 // First image as primary
      }))
    };

    const wine = await wineService.createWine(wineDataWithImages);
    
    logger.info(`Wine created with images: ${wine.name} by admin: ${req.user.email}`);
    
    res.status(201).json({
      success: true,
      message: 'Wine created with images successfully',
      data: wine
    });
  });

  // Update wine (Admin only)
  updateWine = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const wine = await wineService.updateWine(id, req.body);
    
    if (!wine) {
      throw new ApiError(404, 'Wine not found');
    }
    
    logger.info(`Wine updated: ${wine.name} by admin: ${req.user.email}`);
    
    res.status(200).json({
      success: true,
      message: 'Wine updated successfully',
      data: wine
    });
  });

  // Add images to existing wine (Admin only)
  addWineImages = asyncHandler(async (req, res) => {
    const { id } = req.params;
    
    if (!req.files || req.files.length === 0) {
      throw new ApiError(400, 'No images provided');
    }

    // Get existing wine
    const existingWine = await wineService.getWineById(id);
    if (!existingWine) {
      throw new ApiError(404, 'Wine not found');
    }

    // Upload new images
    const wineData = {
      wineName: existingWine.name,
      wineId: id,
      category: existingWine.category.name
    };
    
    const newImageData = await imagekitService.uploadWineImages(req.files, wineData);
    
    // Prepare new image objects
    const newImages = newImageData.map(img => ({
      fileId: img.fileId,
      fileName: img.fileName,
      url: img.url,
      thumbnailUrl: img.thumbnailUrl,
      filePath: img.filePath,
      size: img.size,
      alt: existingWine.name,
      isPrimary: false
    }));

    // Add new images to existing wine
    const updatedWine = await wineService.updateWine(id, {
      $push: { images: { $each: newImages } }
    });

    logger.info(`Images added to wine: ${existingWine.name} by admin: ${req.user.email}`);
    
    res.status(200).json({
      success: true,
      message: `${newImages.length} images added successfully`,
      data: updatedWine
    });
  });

  // Remove wine image (Admin only)
  removeWineImage = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { fileId } = req.body;
    
    if (!fileId) {
      throw new ApiError(400, 'File ID is required');
    }

    // Get existing wine
    const existingWine = await wineService.getWineById(id);
    if (!existingWine) {
      throw new ApiError(404, 'Wine not found');
    }

    // Remove image from ImageKit
    await imagekitService.deleteImage(fileId);

    // Remove image from wine document
    const updatedWine = await wineService.updateWine(id, {
      $pull: { images: { fileId: fileId } }
    });

    logger.info(`Image removed from wine: ${existingWine.name} by admin: ${req.user.email}`);
    
    res.status(200).json({
      success: true,
      message: 'Image removed successfully',
      data: updatedWine
    });
  });

  // Delete wine (Admin only)
  deleteWine = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const result = await wineService.deleteWine(id);
    
    logger.info(`Wine deleted: ${id} by admin: ${req.user.email}`);
    
    res.status(200).json({
      success: true,
      message: result.message
    });
  });

  // Get featured wines
  getFeaturedWines = asyncHandler(async (req, res) => {
    const { limit } = req.query;
    const wines = await wineService.getFeaturedWines(limit);
    
    res.status(200).json({
      success: true,
      message: 'Featured wines fetched successfully',
      data: wines
    });
  });

  // Get bestseller wines
  getBestsellerWines = asyncHandler(async (req, res) => {
    const { limit } = req.query;
    const wines = await wineService.getBestsellerWines(limit);
    
    res.status(200).json({
      success: true,
      message: 'Bestseller wines fetched successfully',
      data: wines
    });
  });

  // Get new arrival wines
  getNewArrivalWines = asyncHandler(async (req, res) => {
    const { limit } = req.query;
    const wines = await wineService.getNewArrivalWines(limit);
    
    res.status(200).json({
      success: true,
      message: 'New arrival wines fetched successfully',
      data: wines
    });
  });

  // Get wines on sale
  getSaleWines = asyncHandler(async (req, res) => {
    const { limit } = req.query;
    const wines = await wineService.getSaleWines(limit);
    
    res.status(200).json({
      success: true,
      message: 'Sale wines fetched successfully',
      data: wines
    });
  });

  // Update wine stock (Admin only)
  updateStock = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { quantity, operation = 'set' } = req.body;
    
    if (typeof quantity !== 'number' || quantity < 0) {
      throw new ApiError(400, 'Quantity must be a positive number');
    }

    const wine = await wineService.updateStock(id, quantity, operation);
    
    logger.info(`Wine stock updated: ${wine.name} - ${operation} ${quantity} by admin: ${req.user.email}`);
    
    res.status(200).json({
      success: true,
      message: 'Stock updated successfully',
      data: {
        id: wine._id,
        name: wine.name,
        stock: wine.stock,
        inStock: wine.inStock
      }
    });
  });

  // Get wine statistics (Admin only)
  getWineStats = asyncHandler(async (req, res) => {
    const stats = await wineService.getWineStats();
    
    res.status(200).json({
      success: true,
      message: 'Wine statistics fetched successfully',
      data: stats
    });
  });
}

export default new WineController();