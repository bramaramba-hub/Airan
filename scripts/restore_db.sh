#!/bin/bash

# Check if backup file is provided
if [ -z "$1" ]; then
    echo "Please provide the backup file path"
    echo "Usage: ./restore_db.sh <backup_file.sql.gz>"
    exit 1
fi

BACKUP_FILE=$1

# Check if file exists
if [ ! -f "$BACKUP_FILE" ]; then
    echo "Backup file not found: $BACKUP_FILE"
    exit 1
fi

# Extract the .gz file if compressed
if [[ "$BACKUP_FILE" == *.gz ]]; then
    echo "Extracting backup file..."
    gunzip -c "$BACKUP_FILE" > "${BACKUP_FILE%.gz}"
    BACKUP_FILE="${BACKUP_FILE%.gz}"
fi

echo "Restoring backup from $BACKUP_FILE..."

# Drop and recreate the database
docker exec -i cortex-postgres psql -U cortex -d postgres -c "
    SELECT pg_terminate_backend(pid) 
    FROM pg_stat_activity 
    WHERE datname = 'cortex_admin' 
    AND pid <> pg_backend_pid();"
docker exec -i cortex-postgres psql -U cortex -d postgres -c "DROP DATABASE IF EXISTS cortex_admin;"
docker exec -i cortex-postgres psql -U cortex -d postgres -c "CREATE DATABASE cortex_admin;"

# Restore the backup
cat "$BACKUP_FILE" | docker exec -i cortex-postgres psql -U cortex -d cortex_admin

echo "Database restore completed successfully!"

# Clean up the extracted file if it was compressed
if [[ "$1" == *.gz ]]; then
    rm "$BACKUP_FILE"
fi 