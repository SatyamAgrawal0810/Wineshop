import categoryService from './categoryService.js';
import { logger } from '../../shared/logger.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import ApiError from '../../shared/utils/ApiError.js';

class CategoryController {
  // Get all categories
  getAllCategories = asyncHandler(async (req, res) => {
    const categories = await categoryService.getAllCategories(req.query);
    
    res.status(200).json({
      success: true,
      message: 'Categories fetched successfully',
      data: categories
    });
  });

  // Get category by ID or slug
  getCategoryById = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const category = await categoryService.getCategoryById(id);
    
    if (!category) {
      throw new ApiError(404, 'Category not found');
    }
    
    res.status(200).json({
      success: true,
      message: 'Category fetched successfully',
      data: category
    });
  });

  // Create new category (Admin only)
  createCategory = asyncHandler(async (req, res) => {
    const category = await categoryService.createCategory(req.body);
    
    logger.info(`Category created: ${category.name} by admin: ${req.user.email}`);
    
    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category
    });
  });

  // Update category (Admin only)
  updateCategory = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const category = await categoryService.updateCategory(id, req.body);
    
    if (!category) {
      throw new ApiError(404, 'Category not found');
    }
    
    logger.info(`Category updated: ${category.name} by admin: ${req.user.email}`);
    
    res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      data: category
    });
  });

  // Delete category (Admin only)
  deleteCategory = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const result = await categoryService.deleteCategory(id);
    
    logger.info(`Category deleted: ${id} by admin: ${req.user.email}`);
    
    res.status(200).json({
      success: true,
      message: result.message
    });
  });

  // Get category tree
  getCategoryTree = asyncHandler(async (req, res) => {
    const categoryTree = await categoryService.getCategoryTree();
    
    res.status(200).json({
      success: true,
      message: 'Category tree fetched successfully',
      data: categoryTree
    });
  });

  // Get subcategories
  getSubcategories = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const subcategories = await categoryService.getSubcategories(id);
    
    res.status(200).json({
      success: true,
      message: 'Subcategories fetched successfully',
      data: subcategories
    });
  });

  // Update category order (Admin only)
  updateCategoryOrder = asyncHandler(async (req, res) => {
    const { categoryOrders } = req.body;
    
    if (!Array.isArray(categoryOrders)) {
      throw new ApiError(400, 'Category orders must be an array');
    }

    const result = await categoryService.updateCategoryOrder(categoryOrders);
    
    logger.info(`Category order updated by admin: ${req.user.email}`);
    
    res.status(200).json({
      success: true,
      message: result.message
    });
  });
}

export default new CategoryController();