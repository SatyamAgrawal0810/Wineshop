import { generateAccessToken } from './token.service.js';
import { Admin } from './adminModel.js';

class AuthService {
  // Generate JWT token
  generateToken(adminId, adminEmail, adminRole) {
    return generateAccessToken({
      id: adminId,
      email: adminEmail,
      role: adminRole,
      type: 'admin'
    });
  }

  // Admin login
  async login(email, password) {
    try {
      // Find admin with password field
      const admin = await Admin.findOne({ email, isActive: true }).select('+password');
      
      if (!admin) {
        throw new Error('Invalid email or password');
      }

      // Check if account is locked
      if (admin.isLocked()) {
        throw new Error('Account is temporarily locked due to too many failed login attempts');
      }

      // Check password
      const isPasswordValid = await admin.comparePassword(password);
      
      if (!isPasswordValid) {
        // Increment login attempts
        await admin.incLoginAttempt();
        throw new Error('Invalid email or password');
      }

      // Reset login attempts on successful login
      await admin.resetLoginAttempts();

      // Generate token with admin data
      const token = this.generateToken(admin._id, admin.email, admin.role);

      // Return admin data (without password)
      const adminData = await Admin.findById(admin._id);
      
      return {
        token,
        admin: adminData
      };
    } catch (error) {
      throw new Error(`Login failed: ${error.message}`);
    }
  }

  // Get admin by ID
  async getAdminById(adminId) {
    try {
      const admin = await Admin.findById(adminId);
      if (!admin) {
        throw new Error('Admin not found');
      }
      return admin;
    } catch (error) {
      throw new Error(`Failed to fetch admin: ${error.message}`);
    }
  }

  // Create admin (Super Admin only)
  async createAdmin(adminData) {
    try {
      const admin = new Admin(adminData);
      await admin.save();
      
      // Return admin data (without password)
      return await Admin.findById(admin._id);
    } catch (error) {
      if (error.code === 11000) {
        throw new Error('Admin with this email already exists');
      }
      throw new Error(`Failed to create admin: ${error.message}`);
    }
  }

  // Update admin
  async updateAdmin(adminId, updateData) {
    try {
      // Remove password from update data if present (use separate method)
      const { password, ...safeUpdateData } = updateData;
      
      const admin = await Admin.findByIdAndUpdate(
        adminId,
        safeUpdateData,
        { new: true, runValidators: true }
      );

      if (!admin) {
        throw new Error('Admin not found');
      }

      return admin;
    } catch (error) {
      if (error.code === 11000) {
        throw new Error('Admin with this email already exists');
      }
      throw new Error(`Failed to update admin: ${error.message}`);
    }
  }

  // Change password
  async changePassword(adminId, currentPassword, newPassword) {
    try {
      const admin = await Admin.findById(adminId).select('+password');
      
      if (!admin) {
        throw new Error('Admin not found');
      }

      // Verify current password
      const isCurrentPasswordValid = await admin.comparePassword(currentPassword);
      
      if (!isCurrentPasswordValid) {
        throw new Error('Current password is incorrect');
      }

      // Update password
      admin.password = newPassword;
      await admin.save();

      return { message: 'Password changed successfully' };
    } catch (error) {
      throw new Error(`Failed to change password: ${error.message}`);
    }
  }

  // Get all admins (Super Admin only)
  async getAllAdmins() {
    try {
      const admins = await Admin.find().sort({ createdAt: -1 });
      return admins;
    } catch (error) {
      throw new Error(`Failed to fetch admins: ${error.message}`);
    }
  }

  // Delete admin (Super Admin only)
  async deleteAdmin(adminId) {
    try {
      const admin = await Admin.findByIdAndDelete(adminId);
      
      if (!admin) {
        throw new Error('Admin not found');
      }

      return { message: 'Admin deleted successfully' };
    } catch (error) {
      throw new Error(`Failed to delete admin: ${error.message}`);
    }
  }

  // Check admin permissions
  hasPermission(admin, permission) {
    return admin.permissions.includes(permission) || admin.role === 'super_admin';
  }

  // Create initial super admin if none exists
  async createInitialAdmin() {
    try {
      const adminCount = await Admin.countDocuments();
      
      if (adminCount === 0) {
        const initialAdmin = new Admin({
          name: 'Super Admin',
          email: process.env.ADMIN_EMAIL || 'admin@winestitute.ng',
          password: process.env.ADMIN_PASSWORD || 'admin123',
          role: 'super_admin'
        });
        
        await initialAdmin.save();
        console.log('✅ Initial super admin created');
        console.log(`📧 Email: ${initialAdmin.email}`);
        console.log(`🔑 Password: ${process.env.ADMIN_PASSWORD || 'admin123'}`);
        
        return initialAdmin;
      }
    } catch (error) {
      console.error('❌ Failed to create initial admin:', error.message);
    }
  }
}

export default new AuthService();