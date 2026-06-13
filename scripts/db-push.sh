#!/usr/bin/env bash
# =============================================================================
# db:push — aplica apenas as migrations pendentes (sem reset)
# =============================================================================
# Uso:  npm run db:push
# =============================================================================
set -euo pipefail

CONTAINER="oficinapro-supabase-db"
DB_NAME="postgres"
DB_USER="postgres"
MIGRATIONS_DIR="$(cd "$(dirname "$0")/.." && pwd)/supabase/migrations"

if ! docker ps --format '{{.Names}}' | grep -q "^${CONTAINER}$"; then
  echo "❌ Container ${CONTAINER} não está em execução."
  echo "   Rode primeiro: docker compose up -d"
  exit 1
fi

echo "📂  Aplicando migrations em ${MIGRATIONS_DIR}..."
if [ -d "${MIGRATIONS_DIR}" ] && [ -n "$(ls -A "${MIGRATIONS_DIR}" 2>/dev/null)" ]; then
  for f in "${MIGRATIONS_DIR}"/*.sql; do
    echo "   → $(basename "$f")"
    docker exec -i "${CONTAINER}" psql -U "${DB_USER}" -d "${DB_NAME}" -v ON_ERROR_STOP=1 < "$f"
  done
else
  echo "   (nenhuma migration encontrada — track be-supabase-bff deve criá-las)"
fi

echo "✅  Migrations aplicadas."
