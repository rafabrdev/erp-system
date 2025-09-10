import { Sequelize, Options } from 'sequelize';
import winston from 'winston';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Configure Winston logger for database operations
const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'database' },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

// Database configuration
const dbConfig: Options = {
  dialect: 'mariadb',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  database: process.env.DB_NAME || 'erp_database',
  username: process.env.DB_USER || 'erp_user',
  password: process.env.DB_PASSWORD || 'erp_pass_2024',
  
  // Connection pool configuration
  pool: {
    min: parseInt(process.env.DB_POOL_MIN || '0'),
    max: parseInt(process.env.DB_POOL_MAX || '5'),
    acquire: parseInt(process.env.DB_POOL_ACQUIRE || '30000'),
    idle: parseInt(process.env.DB_POOL_IDLE || '10000')
  },
  
  // Logging configuration
  logging: process.env.NODE_ENV === 'development' 
    ? (msg: string) => logger.debug(msg)
    : false,
  
  // Model options
  define: {
    timestamps: true,
    underscored: false,
    freezeTableName: true,
    charset: 'utf8mb4',
    collate: 'utf8mb4_unicode_ci'
  },
  
  // Query options
  query: {
    raw: false
  },
  
  // Timezone configuration
  timezone: process.env.TZ || 'America/Sao_Paulo',
  
  // Disable operators aliases for security
  dialectOptions: {
    timezone: process.env.TZ || 'America/Sao_Paulo',
    dateStrings: true,
    typeCast: true,
    supportBigNumbers: true,
    bigNumberStrings: true
  }
};

// Create Sequelize instance
const sequelize = new Sequelize(dbConfig);

// Test database connection
export const testConnection = async (): Promise<void> => {
  try {
    await sequelize.authenticate();
    logger.info('✅ Database connection has been established successfully.');
  } catch (error) {
    logger.error('❌ Unable to connect to the database:', error);
    throw error;
  }
};

// Sync database (use with caution in production)
export const syncDatabase = async (force = false): Promise<void> => {
  try {
    if (process.env.NODE_ENV === 'production' && force) {
      logger.warn('⚠️ Force sync is not recommended in production!');
      return;
    }
    
    await sequelize.sync({ force, alter: !force });
    logger.info(`✅ Database synchronized successfully (force: ${force})`);
  } catch (error) {
    logger.error('❌ Error synchronizing database:', error);
    throw error;
  }
};

// Close database connection
export const closeConnection = async (): Promise<void> => {
  try {
    await sequelize.close();
    logger.info('✅ Database connection closed successfully.');
  } catch (error) {
    logger.error('❌ Error closing database connection:', error);
    throw error;
  }
};

// Export sequelize instance and logger
export { sequelize, logger };
export default sequelize;
