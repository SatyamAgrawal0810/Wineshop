import connectDb from '../shared/db.js';
import { Admin } from '../modules/auth/adminModel.js';
import { logger } from '../shared/logger.js';
import { env } from '../config/env.js';
import dotenv from 'dotenv';
dotenv.config();
 
const admin = async () => {
  await connectDb();

  const exist = await Admin.findOne({ email: env.ADMIN_EMAIL });
  if (exist) {
    logger.info('Admin already exists');
  } else {
    const newAdmin = new Admin({
      name: env.ADMIN_NAME,
      email: env.ADMIN_EMAIL,
      password: env.ADMIN_PASSWORD,
      role: 'admin',
    });
    await newAdmin.save();
    logger.info('Admin user created successfully');
  }

  process.exit(0);
};
admin();
