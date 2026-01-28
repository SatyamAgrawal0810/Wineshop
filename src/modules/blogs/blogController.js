import blogService from './blogService.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import ApiError from '../../shared/utils/ApiError.js';

// Get all blogs
export const getAllBlogs = asyncHandler(async (req, res) => {
  const result = await blogService.getAllBlogs(req.query);

  res.status(200).json({
    success: true,
    message: 'Blogs fetched successfully',
    data: result
  });
});

// Get blog by slug
export const getBlogBySlug = asyncHandler(async (req, res) => {
  const blog = await blogService.getBlogBySlug(req.params.slug);

  res.status(200).json({
    success: true,
    message: 'Blog fetched successfully',
    data: { blog }
  });
});

// Create blog (Admin only)
export const createBlog = asyncHandler(async (req, res) => {
  const blog = await blogService.createBlog(req.body, req.user.id);

  res.status(201).json({
    success: true,
    message: 'Blog created successfully',
    data: { blog }
  });
});

// Update blog (Admin only)
export const updateBlog = asyncHandler(async (req, res) => {
  const blog = await blogService.updateBlog(req.params.id, req.body);

  res.status(200).json({
    success: true,
    message: 'Blog updated successfully',
    data: { blog }
  });
});

// Delete blog (Admin only)
export const deleteBlog = asyncHandler(async (req, res) => {
  const result = await blogService.deleteBlog(req.params.id);

  res.status(200).json({
    success: true,
    message: result.message
  });
});

// Get blog stats (Admin only)
export const getBlogStats = asyncHandler(async (req, res) => {
  const stats = await blogService.getBlogStats();

  res.status(200).json({
    success: true,
    message: 'Blog stats fetched successfully',
    data: { stats }
  });
});

// Like blog
export const likeBlog = asyncHandler(async (req, res) => {
  const blog = await blogService.likeBlog(req.params.id);

  res.status(200).json({
    success: true,
    message: 'Blog liked successfully',
    data: { blog }
  });
});
