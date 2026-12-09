const path = require('path');
const crypto = require('crypto');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const ROOT_DIR = path.resolve(__dirname, '../..');

const CATEGORIES = [
  'Fashion',
  'Art',
  'Food',
  'Travel',
  'Interior Design',
  'Photography',
  'Technology',
  'DIY and Crafts',
  'Nature',
];

const devFallbackSecret = crypto.createHash('sha256').update(ROOT_DIR).digest('hex');

module.exports = {
  ROOT_DIR,
  PORT: Number(process.env.PORT) || 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT_SECRET: process.env.JWT_SECRET || devFallbackSecret,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  DB_PATH: path.resolve(ROOT_DIR, process.env.DB_PATH || './backend/db/pinlogic.db'),
  UPLOAD_DIR: path.resolve(ROOT_DIR, process.env.UPLOAD_DIR || './uploads'),
  MAX_UPLOAD_MB: Number(process.env.MAX_UPLOAD_MB) || 8,
  SEED_ENABLED: process.env.SEED_ENABLED !== 'false',
  CATEGORIES,
};
