#!/bin/bash

# Create backup directory if it doesn't exist
BACKUP_DIR="./backups/database"
mkdir -p $BACKUP_DIR

# Generate timestamp for the backup file
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/cortex_admin_backup_$TIMESTAMP.sql"

# Create the backup
echo "Creating backup of cortex_admin database..."
docker exec cortex-postgres pg_dump -U cortex -d cortex_admin > $BACKUP_FILE

# Compress the backup
gzip $BACKUP_FILE
echo "Backup completed: ${BACKUP_FILE}.gz"

# Keep only last 5 backups
echo "Cleaning old backups..."
ls -t $BACKUP_DIR/cortex_admin_backup_*.sql.gz | tail -n +6 | xargs -r rm

echo "Backup process completed successfully!" 