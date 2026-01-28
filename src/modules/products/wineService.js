import { Wine } from './wineModel.js';
import { WineCategory } from '../categories/categoryModel.js';

class WineService {
  // Get all wines with filtering, pagination, and sorting
  async getAllWines(query = {}) {
    try {
      const {
        page = 1,
        limit = 12,
        category,
        type,
        minPrice,
        maxPrice,
        featured,
        bestseller,
        newArrival,
        onSale,
        inStock,
        search,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = query;

      // Build filter object
      const filter = { status: 'active' };

      if (category) filter.category = category;
      if (type) filter.type = type;
      if (featured !== undefined) filter.featured = featured === 'true';
      if (bestseller !== undefined) filter.bestseller = bestseller === 'true';
      if (newArrival !== undefined) filter.newArrival = newArrival === 'true';
      if (onSale !== undefined) filter.onSale = onSale === 'true';
      if (inStock !== undefined) filter.inStock = inStock === 'true';

      // Price range filter
      if (minPrice || maxPrice) {
        filter.price = {};
        if (minPrice) filter.price.$gte = parseFloat(minPrice);
        if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
      }

      // Search filter
      if (search) {
        filter.$text = { $search: search };
      }

      // Sorting
      const sort = {};
      sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

      // Execute query with pagination
      const skip = (parseInt(page) - 1) * parseInt(limit);
      
      const [wines, total] = await Promise.all([
        Wine.find(filter)
          .populate('category', 'name slug')
          .sort(sort)
          .skip(skip)
          .limit(parseInt(limit))
          .lean(),
        Wine.countDocuments(filter)
      ]);

      return {
        wines,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / parseInt(limit)),
          totalItems: total,
          itemsPerPage: parseInt(limit)
        }
      };
    } catch (error) {
      throw new Error(`Failed to fetch wines: ${error.message}`);
    }
  }

  // Get wine by ID or slug
  async getWineById(identifier) {
    try {
      const wine = await Wine.findOne({
        $or: [
          { _id: identifier },
          { 'seo.slug': identifier }
        ],
        status: 'active'
      }).populate('category', 'name slug description');

      if (!wine) {
        throw new Error('Wine not found');
      }

      return wine;
    } catch (error) {
      throw new Error(`Failed to fetch wine: ${error.message}`);
    }
  }

  // Create new wine (Admin only)
  async createWine(wineData) {
    try {
      const wine = new Wine(wineData);
      await wine.save();
      return await Wine.findById(wine._id).populate('category');
    } catch (error) {
      if (error.code === 11000) {
        throw new Error('Wine with this slug already exists');
      }
      throw new Error(`Failed to create wine: ${error.message}`);
    }
  }

  // Update wine (Admin only)
  async updateWine(id, updateData) {
    try {
      const wine = await Wine.findByIdAndUpdate(
        id,
        updateData,
        { new: true, runValidators: true }
      ).populate('category');

      if (!wine) {
        throw new Error('Wine not found');
      }

      return wine;
    } catch (error) {
      if (error.code === 11000) {
        throw new Error('Wine with this slug already exists');
      }
      throw new Error(`Failed to update wine: ${error.message}`);
    }
  }

  // Delete wine (Admin only)
  async deleteWine(id) {
    try {
      const wine = await Wine.findByIdAndDelete(id);
      if (!wine) {
        throw new Error('Wine not found');
      }
      return { message: 'Wine deleted successfully' };
    } catch (error) {
      throw new Error(`Failed to delete wine: ${error.message}`);
    }
  }

  // Get featured wines
  async getFeaturedWines(limit = 8) {
    try {
      const wines = await Wine.find({
        featured: true,
        status: 'active',
        inStock: true
      })
        .populate('category', 'name slug')
        .sort({ createdAt: -1 })
        .limit(parseInt(limit))
        .lean();

      return wines;
    } catch (error) {
      throw new Error(`Failed to fetch featured wines: ${error.message}`);
    }
  }

  // Get bestseller wines
  async getBestsellerWines(limit = 8) {
    try {
      const wines = await Wine.find({
        bestseller: true,
        status: 'active',
        inStock: true
      })
        .populate('category', 'name slug')
        .sort({ 'ratings.average': -1, 'ratings.count': -1 })
        .limit(parseInt(limit))
        .lean();

      return wines;
    } catch (error) {
      throw new Error(`Failed to fetch bestseller wines: ${error.message}`);
    }
  }

  // Get new arrival wines
  async getNewArrivalWines(limit = 8) {
    try {
      const wines = await Wine.find({
        newArrival: true,
        status: 'active',
        inStock: true
      })
        .populate('category', 'name slug')
        .sort({ createdAt: -1 })
        .limit(parseInt(limit))
        .lean();

      return wines;
    } catch (error) {
      throw new Error(`Failed to fetch new arrival wines: ${error.message}`);
    }
  }

  // Get wines on sale
  async getSaleWines(limit = 8) {
    try {
      const wines = await Wine.find({
        onSale: true,
        status: 'active',
        inStock: true
      })
        .populate('category', 'name slug')
        .sort({ createdAt: -1 })
        .limit(parseInt(limit))
        .lean();

      return wines;
    } catch (error) {
      throw new Error(`Failed to fetch sale wines: ${error.message}`);
    }
  }

  // Update wine stock
  async updateStock(id, quantity, operation = 'set') {
    try {
      const wine = await Wine.findById(id);
      if (!wine) {
        throw new Error('Wine not found');
      }

      if (operation === 'increment') {
        wine.stock += quantity;
      } else if (operation === 'decrement') {
        wine.stock = Math.max(0, wine.stock - quantity);
      } else {
        wine.stock = quantity;
      }

      wine.inStock = wine.stock > 0;
      await wine.save();

      return wine;
    } catch (error) {
      throw new Error(`Failed to update stock: ${error.message}`);
    }
  }

  // Get wine statistics (Admin only)
  async getWineStats() {
    try {
      const [
        totalWines,
        activeWines,
        inStockWines,
        featuredWines,
        categoriesCount,
        averagePrice
      ] = await Promise.all([
        Wine.countDocuments(),
        Wine.countDocuments({ status: 'active' }),
        Wine.countDocuments({ inStock: true, status: 'active' }),
        Wine.countDocuments({ featured: true, status: 'active' }),
        WineCategory.countDocuments({ isActive: true }),
        Wine.aggregate([
          { $match: { status: 'active' } },
          { $group: { _id: null, avgPrice: { $avg: '$price' } } }
        ])
      ]);

      return {
        totalWines,
        activeWines,
        inStockWines,
        featuredWines,
        categoriesCount,
        averagePrice: averagePrice[0]?.avgPrice || 0
      };
    } catch (error) {
      throw new Error(`Failed to fetch wine statistics: ${error.message}`);
    }
  }
}

export default new WineService();