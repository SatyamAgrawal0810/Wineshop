import { Blog } from './blogModel.js';

class BlogService {
  // Get all blogs with filtering
  async getAllBlogs(query = {}) {
    try {
      const { 
        status, 
        category, 
        featured, 
        search,
        page = 1, 
        limit = 10,
        sort = '-publishedAt'
      } = query;

      const filter = {};
      
      if (status) filter.status = status;
      if (category) filter.category = category;
      if (featured !== undefined) filter.featured = featured === 'true';
      
      if (search) {
        filter.$or = [
          { title: { $regex: search, $options: 'i' } },
          { content: { $regex: search, $options: 'i' } },
          { tags: { $in: [new RegExp(search, 'i')] } }
        ];
      }

      const skip = (page - 1) * limit;

      const blogs = await Blog.find(filter)
        .populate('author', 'name email')
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit))
        .lean();

      const total = await Blog.countDocuments(filter);

      return {
        blogs,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      throw new Error(`Failed to fetch blogs: ${error.message}`);
    }
  }

  // Get blog by ID or slug
  async getBlogBySlug(slug) {
    try {
      const blog = await Blog.findOne({ slug })
        .populate('author', 'name email');
      
      if (!blog) {
        throw new Error('Blog not found');
      }

      // Increment views
      blog.views += 1;
      await blog.save();

      return blog;
    } catch (error) {
      throw new Error(`Failed to fetch blog: ${error.message}`);
    }
  }

  // Create blog
  async createBlog(blogData, authorId) {
    try {
      const blog = new Blog({
        ...blogData,
        author: authorId
      });

      await blog.save();
      return blog;
    } catch (error) {
      throw new Error(`Failed to create blog: ${error.message}`);
    }
  }

  // Update blog
  async updateBlog(id, blogData) {
    try {
      const blog = await Blog.findByIdAndUpdate(
        id,
        { $set: blogData },
        { new: true, runValidators: true }
      ).populate('author', 'name email');

      if (!blog) {
        throw new Error('Blog not found');
      }

      return blog;
    } catch (error) {
      throw new Error(`Failed to update blog: ${error.message}`);
    }
  }

  // Delete blog
  async deleteBlog(id) {
    try {
      const blog = await Blog.findByIdAndDelete(id);
      
      if (!blog) {
        throw new Error('Blog not found');
      }

      return { message: 'Blog deleted successfully' };
    } catch (error) {
      throw new Error(`Failed to delete blog: ${error.message}`);
    }
  }

  // Get blog stats
  async getBlogStats() {
    try {
      const totalBlogs = await Blog.countDocuments();
      const published = await Blog.countDocuments({ status: 'published' });
      const drafts = await Blog.countDocuments({ status: 'draft' });
      const totalViews = await Blog.aggregate([
        { $group: { _id: null, total: { $sum: '$views' } } }
      ]);

      return {
        totalBlogs,
        published,
        drafts,
        totalViews: totalViews[0]?.total || 0
      };
    } catch (error) {
      throw new Error(`Failed to fetch blog stats: ${error.message}`);
    }
  }

  // Like blog
  async likeBlog(id) {
    try {
      const blog = await Blog.findByIdAndUpdate(
        id,
        { $inc: { likes: 1 } },
        { new: true }
      );

      if (!blog) {
        throw new Error('Blog not found');
      }

      return blog;
    } catch (error) {
      throw new Error(`Failed to like blog: ${error.message}`);
    }
  }
}

export default new BlogService();
