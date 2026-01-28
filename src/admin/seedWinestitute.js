import dotenv from 'dotenv';
dotenv.config();

import connectDb from '../shared/db.js';
import { Admin } from '../modules/auth/adminModel.js';
import { WineCategory } from '../modules/categories/categoryModel.js';
import { logger } from '../shared/logger.js';

const seedData = async () => {
  try {
    await connectDb();
    
    // Create initial admin if none exists
    const adminCount = await Admin.countDocuments();
    
    if (adminCount === 0) {
      const initialAdmin = new Admin({
        name: 'Winestitute Admin',
        email: process.env.ADMIN_EMAIL || 'admin@winestitute.ng',
        password: process.env.ADMIN_PASSWORD || 'admin123',
        role: 'admin'
      });
      
      await initialAdmin.save();
      logger.info('✅ Initial admin created');
      logger.info(`📧 Email: ${initialAdmin.email}`);
      logger.info(`🔑 Password: ${process.env.ADMIN_PASSWORD || 'admin123'}`);
    } else {
      logger.info('ℹ️  Admin already exists, skipping admin creation');
    }

    // Create initial wine categories
    const categoryCount = await WineCategory.countDocuments();
    
    if (categoryCount === 0) {
      const categories = [
        {
          name: 'Red Wine',
          description: 'Full-bodied red wines from premium vineyards',
          sortOrder: 1
        },
        {
          name: 'White Wine',
          description: 'Crisp and refreshing white wines',
          sortOrder: 2
        },
        {
          name: 'Rosé Wine',
          description: 'Light and elegant rosé wines',
          sortOrder: 3
        },
        {
          name: 'Sparkling Wine',
          description: 'Celebration sparkling wines and champagnes',
          sortOrder: 4
        },
        {
          name: 'Noble Hill Collection',
          description: 'Exclusive Noble Hill wines distributed by Winestitute',
          sortOrder: 0
        }
      ];

      for (const categoryData of categories) {
        const category = new WineCategory(categoryData);
        await category.save();
        logger.info(`✅ Category created: ${category.name}`);
      }
    } else {
      logger.info('ℹ️  Categories already exist, skipping category creation');
    }

    logger.info('🎉 Database seeding completed successfully');
    process.exit(0);
    
  } catch (error) {
    logger.error('❌ Database seeding failed:', error);
    process.exit(1);
  }
};

seedData();