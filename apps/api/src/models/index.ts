import { sequelize, testConnection, syncDatabase, closeConnection, logger } from '../config/database';
import User, { UserRole } from './User';
import RefreshToken from './RefreshToken';

// Export all models
export {
  sequelize,
  User,
  UserRole,
  RefreshToken,
  logger
};

// Initialize database connection and models
export const initializeDatabase = async (sync = false): Promise<void> => {
  try {
    // Test database connection
    await testConnection();
    
    // Sync database if requested (be careful in production)
    if (sync) {
      await syncDatabase(false);
    }
    
    logger.info('✅ Database and models initialized successfully');
  } catch (error) {
    logger.error('❌ Failed to initialize database:', error);
    throw error;
  }
};

// Close database connection
export const closeDatabaseConnection = async (): Promise<void> => {
  try {
    await closeConnection();
  } catch (error) {
    logger.error('❌ Error closing database connection:', error);
    throw error;
  }
};

// Export database utilities
export { testConnection, syncDatabase, closeConnection };

export default {
  sequelize,
  User,
  RefreshToken,
  initializeDatabase,
  closeDatabaseConnection
};
