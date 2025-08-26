#!/bin/bash

# Get the directory where the script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

# Generate timestamp for the export files
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
SCHEMA_FILE="$SCRIPT_DIR/schema_$TIMESTAMP.sql"
DATA_FILE="$SCRIPT_DIR/data_$TIMESTAMP.sql"
COMBINED_FILE="$SCRIPT_DIR/full_export_$TIMESTAMP.sql"

echo "Exporting database schema and data..."

# Export schema and data
echo "-- Schema and data export generated on $(date)" > $COMBINED_FILE
docker exec -i cortex-postgres psql -U cortex -d cortex_admin -t -A -f - < "$SCRIPT_DIR/generate_db_script.sql" | grep -v '^$' | sed 's/^[[:space:]]*//' >> $COMBINED_FILE

echo "Export saved to: $COMBINED_FILE"
echo "Export completed successfully!" 