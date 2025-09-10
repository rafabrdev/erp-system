-- ==============================================
-- ERP Database Initial Schema
-- Created: 2024
-- Database: MariaDB 11.2
-- ==============================================

-- Ensure UTF8MB4 for full Unicode support
SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

-- ==============================================
-- Create Users Table with RBAC Support
-- ==============================================
CREATE TABLE IF NOT EXISTS `users` (
  `id` CHAR(36) NOT NULL DEFAULT (UUID()),
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('client', 'support', 'admin', 'master') NOT NULL DEFAULT 'client',
  `isActive` BOOLEAN DEFAULT TRUE,
  `emailVerified` BOOLEAN DEFAULT FALSE,
  `emailVerificationToken` VARCHAR(255) NULL,
  `passwordResetToken` VARCHAR(255) NULL,
  `passwordResetExpires` DATETIME NULL,
  `lastLogin` DATETIME NULL,
  `loginAttempts` INT DEFAULT 0,
  `lockedUntil` DATETIME NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deletedAt` DATETIME NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_unique` (`email`),
  INDEX `users_role_idx` (`role`),
  INDEX `users_deleted_at_idx` (`deletedAt`),
  INDEX `users_is_active_idx` (`isActive`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================
-- Create Refresh Tokens Table
-- ==============================================
CREATE TABLE IF NOT EXISTS `refresh_tokens` (
  `id` CHAR(36) NOT NULL DEFAULT (UUID()),
  `token` VARCHAR(500) NOT NULL,
  `userId` CHAR(36) NOT NULL,
  `expiresAt` DATETIME NOT NULL,
  `createdByIp` VARCHAR(45) NULL,
  `revokedAt` DATETIME NULL,
  `revokedByIp` VARCHAR(45) NULL,
  `replacedByToken` VARCHAR(500) NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `refresh_tokens_token_unique` (`token`),
  INDEX `refresh_tokens_user_id_idx` (`userId`),
  INDEX `refresh_tokens_expires_at_idx` (`expiresAt`),
  CONSTRAINT `refresh_tokens_user_id_fk` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================
-- Create Audit Logs Table (LGPD Compliance)
-- ==============================================
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` CHAR(36) NOT NULL DEFAULT (UUID()),
  `userId` CHAR(36) NULL,
  `action` VARCHAR(100) NOT NULL,
  `entityType` VARCHAR(100) NULL,
  `entityId` VARCHAR(100) NULL,
  `oldValues` JSON NULL,
  `newValues` JSON NULL,
  `ipAddress` VARCHAR(45) NULL,
  `userAgent` TEXT NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `audit_logs_user_id_idx` (`userId`),
  INDEX `audit_logs_action_idx` (`action`),
  INDEX `audit_logs_entity_idx` (`entityType`, `entityId`),
  INDEX `audit_logs_created_at_idx` (`createdAt`),
  CONSTRAINT `audit_logs_user_id_fk` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================
-- Create Rate Limit Table
-- ==============================================
CREATE TABLE IF NOT EXISTS `rate_limits` (
  `id` CHAR(36) NOT NULL DEFAULT (UUID()),
  `key` VARCHAR(255) NOT NULL,
  `points` INT NOT NULL DEFAULT 0,
  `expire` DATETIME NOT NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `rate_limits_key_unique` (`key`),
  INDEX `rate_limits_expire_idx` (`expire`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================
-- Create User Consents Table (LGPD)
-- ==============================================
CREATE TABLE IF NOT EXISTS `user_consents` (
  `id` CHAR(36) NOT NULL DEFAULT (UUID()),
  `userId` CHAR(36) NOT NULL,
  `consentType` ENUM('terms', 'privacy', 'marketing', 'cookies') NOT NULL,
  `accepted` BOOLEAN NOT NULL DEFAULT FALSE,
  `ipAddress` VARCHAR(45) NULL,
  `userAgent` TEXT NULL,
  `version` VARCHAR(20) NOT NULL DEFAULT '1.0',
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_consents_unique` (`userId`, `consentType`, `version`),
  INDEX `user_consents_user_id_idx` (`userId`),
  INDEX `user_consents_type_idx` (`consentType`),
  CONSTRAINT `user_consents_user_id_fk` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================
-- Insert Default Master User (Development Only)
-- Password: Master@2024 (should be hashed in production)
-- ==============================================
INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `isActive`, `emailVerified`) 
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Master Admin',
  'master@erp.local',
  '$2b$12$TEMP_HASH_REPLACE_IN_PRODUCTION', -- Placeholder - will be replaced with bcrypt hash
  'master',
  TRUE,
  TRUE
) ON DUPLICATE KEY UPDATE `id` = `id`;

-- ==============================================
-- Create Stored Procedures
-- ==============================================

-- Procedure to clean expired tokens
DELIMITER $$
CREATE PROCEDURE IF NOT EXISTS `sp_clean_expired_tokens`()
BEGIN
  DELETE FROM `refresh_tokens` WHERE `expiresAt` < NOW();
  DELETE FROM `rate_limits` WHERE `expire` < NOW();
END$$
DELIMITER ;

-- Procedure to get user data for LGPD export
DELIMITER $$
CREATE PROCEDURE IF NOT EXISTS `sp_export_user_data`(IN p_userId CHAR(36))
BEGIN
  -- User basic data
  SELECT 'user_data' as data_type, u.* FROM `users` u WHERE u.`id` = p_userId;
  
  -- User consents
  SELECT 'consents' as data_type, uc.* FROM `user_consents` uc WHERE uc.`userId` = p_userId;
  
  -- User audit logs
  SELECT 'audit_logs' as data_type, al.* FROM `audit_logs` al WHERE al.`userId` = p_userId;
END$$
DELIMITER ;

-- ==============================================
-- Create Events for Maintenance
-- ==============================================

-- Enable Event Scheduler
SET GLOBAL event_scheduler = ON;

-- Event to clean expired tokens daily
CREATE EVENT IF NOT EXISTS `evt_clean_expired_tokens`
ON SCHEDULE EVERY 1 DAY
STARTS CURRENT_TIMESTAMP
DO CALL sp_clean_expired_tokens();

-- ==============================================
-- Create Views for Analytics
-- ==============================================

-- View for active users summary
CREATE OR REPLACE VIEW `v_active_users_summary` AS
SELECT 
  `role`,
  COUNT(*) as total,
  SUM(CASE WHEN `emailVerified` = TRUE THEN 1 ELSE 0 END) as verified,
  SUM(CASE WHEN `lastLogin` > DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) as active_last_30_days
FROM `users`
WHERE `deletedAt` IS NULL AND `isActive` = TRUE
GROUP BY `role`;

-- ==============================================
-- Indexes for Performance
-- ==============================================

-- Additional composite indexes
CREATE INDEX `idx_users_email_active` ON `users` (`email`, `isActive`);
CREATE INDEX `idx_refresh_tokens_user_expires` ON `refresh_tokens` (`userId`, `expiresAt`);
CREATE INDEX `idx_audit_logs_date_user` ON `audit_logs` (`createdAt`, `userId`);

-- ==============================================
-- Grant Permissions (Production Only)
-- ==============================================
-- GRANT SELECT, INSERT, UPDATE, DELETE ON erp_database.* TO 'erp_user'@'%';
-- FLUSH PRIVILEGES;
