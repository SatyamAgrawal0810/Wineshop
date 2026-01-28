import authService from './authService.js';
import { logger } from '../../shared/logger.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import ApiError from '../../shared/utils/ApiError.js';

class AuthController {
  // Admin login
  login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    
    if (!email || !password) {
      throw new ApiError(400, 'Email and password are required');
    }

    const result = await authService.login(email, password);
    
    // Set HTTP-only cookie with token
    res.cookie('token', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    logger.info(`Admin login successful: ${result.admin.email}`);
    
    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        admin: result.admin,
        token: result.token
      }
    });
  });

  // Admin logout
  logout = asyncHandler(async (req, res) => {
    // Clear the cookie
    res.clearCookie('token');
    
    logger.info(`Admin logout: ${req.user?.email}`);
    
    res.status(200).json({
      success: true,
      message: 'Logout successful'
    });
  });

  // Get current admin profile
  getProfile = asyncHandler(async (req, res) => {
    // Get full admin data from database since req.user only has basic info
    const admin = await authService.getAdminById(req.user.id);
    
    res.status(200).json({
      success: true,
      message: 'Profile fetched successfully',
      data: admin
    });
  });

  // Update admin profile
  updateProfile = asyncHandler(async (req, res) => {
    const { name } = req.body;
    
    // Email cannot be changed - single admin account
    const updatedAdmin = await authService.updateAdmin(req.user.id, {
      name
    });
    
    logger.info(`Profile updated: ${updatedAdmin.email}`);
    
    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: updatedAdmin
    });
  });

  // Change password
  changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    
    if (!currentPassword || !newPassword || !confirmPassword) {
      throw new ApiError(400, 'All password fields are required');
    }

    if (newPassword !== confirmPassword) {
      throw new ApiError(400, 'New passwords do not match');
    }

    if (newPassword.length < 6) {
      throw new ApiError(400, 'Password must be at least 6 characters long');
    }

    const result = await authService.changePassword(
      req.user.id,
      currentPassword,
      newPassword
    );
    
    logger.info(`Password changed: ${req.user.email}`);
    
    res.status(200).json({
      success: true,
      message: result.message
    });
  });

  // Create new admin (Admin only)
  createAdmin = asyncHandler(async (req, res) => {
    // Role check is handled by authorize middleware
    const admin = await authService.createAdmin(req.body);
    
    logger.info(`New admin created: ${admin.email} by ${req.user.email}`);
    
    res.status(201).json({
      success: true,
      message: 'Admin created successfully',
      data: admin
    });
  });

  // Get all admins (Admin only)
  getAllAdmins = asyncHandler(async (req, res) => {
    // Role check is handled by authorize middleware
    const admins = await authService.getAllAdmins();
    
    res.status(200).json({
      success: true,
      message: 'Admins fetched successfully',
      data: admins
    });
  });

  // Update admin (Admin only)
  updateAdmin = asyncHandler(async (req, res) => {
    // Role check is handled by authorize middleware
    const { id } = req.params;
    const updatedAdmin = await authService.updateAdmin(id, req.body);
    
    logger.info(`Admin updated: ${updatedAdmin.email} by ${req.user.email}`);
    
    res.status(200).json({
      success: true,
      message: 'Admin updated successfully',
      data: updatedAdmin
    });
  });

  // Delete admin (Admin only)
  deleteAdmin = asyncHandler(async (req, res) => {
    // Role check is handled by authorize middleware
    const { id } = req.params;
    
    // Prevent deleting own account
    if (id === req.user.id) {
      throw new ApiError(400, 'Cannot delete your own account');
    }

    const result = await authService.deleteAdmin(id);
    
    logger.info(`Admin deleted: ${id} by ${req.user.email}`);
    
    res.status(200).json({
      success: true,
      message: result.message
    });
  });
}

export default new AuthController();