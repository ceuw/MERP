import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/dialup-erp',
  jwtSecret: process.env.JWT_SECRET || 'dev-insecure-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  owner1: {
    name: process.env.OWNER_1_NAME || 'Sidhartha Sutradhar',
    email: process.env.OWNER_1_EMAIL || 'sidhartha@dialupclothes.com',
    password: process.env.OWNER_1_PASSWORD || 'ChangeMe123!',
  },
  owner2: {
    name: process.env.OWNER_2_NAME || 'Prithis Banik',
    email: process.env.OWNER_2_EMAIL || 'prithis@dialupclothes.com',
    password: process.env.OWNER_2_PASSWORD || 'ChangeMe123!',
  },
};
