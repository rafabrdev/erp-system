#!/bin/bash

# Backup script for MariaDB
# Usage: ./backup.sh

# Configuration
BACKUP_DIR="/backup"
DATE=$(date +%Y%m%d_%H%M%S)
DB_NAME="${DB_NAME:-erp_database}"
DB_USER="${DB_USER:-erp_user}"
DB_PASSWORD="${DB_PASSWORD:-erp_pass_2024}"
CONTAINER_NAME="erp_mariadb"

# Create backup directory if not exists
mkdir -p $BACKUP_DIR

# Create backup
echo "Starting backup for database: $DB_NAME"
docker exec $CONTAINER_NAME mysqldump -u$DB_USER -p$DB_PASSWORD $DB_NAME > "$BACKUP_DIR/backup_${DB_NAME}_${DATE}.sql"

# Compress backup
gzip "$BACKUP_DIR/backup_${DB_NAME}_${DATE}.sql"

# Remove backups older than 7 days
find $BACKUP_DIR -name "backup_${DB_NAME}_*.sql.gz" -mtime +7 -delete

echo "Backup completed: backup_${DB_NAME}_${DATE}.sql.gz"
echo "Location: $BACKUP_DIR"

# List recent backups
echo ""
echo "Recent backups:"
ls -lh $BACKUP_DIR/*.gz | tail -5
