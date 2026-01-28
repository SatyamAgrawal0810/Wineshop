import { WineCategory } from './categoryModel.js';

class CategoryService {
  // Get all categories
  async getAllCategories(query = {}) {
    try {
      const { includeInactive = false, parentOnly = false } = query;
      
      const filter = {};
      if (!includeInactive) {
        filter.isActive = true;
      }
      if (parentOnly) {
        filter.parentCategory = null;
      }

      const categories = await WineCategory.find(filter)
        .populate('parentCategory', 'name slug')
        .sort({ sortOrder: 1, name: 1 })
        .lean();

      return categories;
    } catch (error) {
      throw new Error(`Failed to fetch categories: ${error.message}`);
    }
  }

  // Get category by ID or slug
  async getCategoryById(identifier) {
    try {
      const category = await WineCategory.findOne({
        $or: [
          { _id: identifier },
          { slug: identifier }
        ]
      }).populate('parentCategory', 'name slug');

      if (!category) {
        throw new Error('Category not found');
      }

      return category;
    } catch (error) {
      throw new Error(`Failed to fetch category: ${error.message}`);
    }
  }

  // Create new category (Admin only)
  async createCategory(categoryData) {
    try {
      const category = new WineCategory(categoryData);
      await category.save();
      return await WineCategory.findById(category._id).populate('parentCategory');
    } catch (error) {
      if (error.code === 11000) {
        throw new Error('Category with this name or slug already exists');
      }
      throw new Error(`Failed to create category: ${error.message}`);
    }
  }

  // Update category (Admin only)
  async updateCategory(id, updateData) {
    try {
      const category = await WineCategory.findByIdAndUpdate(
        id,
        updateData,
        { new: true, runValidators: true }
      ).populate('parentCategory');

      if (!category) {
        throw new Error('Category not found');
      }

      return category;
    } catch (error) {
      if (error.code === 11000) {
        throw new Error('Category with this name or slug already exists');
      }
      throw new Error(`Failed to update category: ${error.message}`);
    }
  }

  // Delete category (Admin only)
  async deleteCategory(id) {
    try {
      // Check if category has wines
      const Wine = (await import('../products/wineModel.js')).Wine;
      const wineCount = await Wine.countDocuments({ category: id });
      
      if (wineCount > 0) {
        throw new Error('Cannot delete category with existing wines');
      }

      // Check if category has subcategories
      const subcategoryCount = await WineCategory.countDocuments({ parentCategory: id });
      
      if (subcategoryCount > 0) {
        throw new Error('Cannot delete category with existing subcategories');
      }

      const category = await WineCategory.findByIdAndDelete(id);
      if (!category) {
        throw new Error('Category not found');
      }

      return { message: 'Category deleted successfully' };
    } catch (error) {
      throw new Error(`Failed to delete category: ${error.message}`);
    }
  }

  // Get category tree structure
  async getCategoryTree() {
    try {
      const categories = await WineCategory.find({ isActive: true })
        .sort({ sortOrder: 1, name: 1 })
        .lean();

      // Build tree structure
      const categoryMap = {};
      const rootCategories = [];

      // First pass: create map
      categories.forEach(cat => {
        categoryMap[cat._id] = { ...cat, children: [] };
      });

      // Second pass: build tree
      categories.forEach(cat => {
        if (cat.parentCategory) {
          const parent = categoryMap[cat.parentCategory];
          if (parent) {
            parent.children.push(categoryMap[cat._id]);
          }
        } else {
          rootCategories.push(categoryMap[cat._id]);
        }
      });

      return rootCategories;
    } catch (error) {
      throw new Error(`Failed to fetch category tree: ${error.message}`);
    }
  }

  // Get subcategories of a category
  async getSubcategories(parentId) {
    try {
      const subcategories = await WineCategory.find({
        parentCategory: parentId,
        isActive: true
      })
        .sort({ sortOrder: 1, name: 1 })
        .lean();

      return subcategories;
    } catch (error) {
      throw new Error(`Failed to fetch subcategories: ${error.message}`);
    }
  }

  // Update category order
  async updateCategoryOrder(categoryOrders) {
    try {
      const updatePromises = categoryOrders.map(({ id, sortOrder }) =>
        WineCategory.findByIdAndUpdate(id, { sortOrder })
      );

      await Promise.all(updatePromises);
      return { message: 'Category order updated successfully' };
    } catch (error) {
      throw new Error(`Failed to update category order: ${error.message}`);
    }
  }
}

export default new CategoryService();