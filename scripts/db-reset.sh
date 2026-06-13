#!/usr/bin/env bash
# =============================================================================
# db:reset — drop + recreate schema + apply migrations + seed
# =============================================================================
# Uso:  npm run db:reset
#       ou:  bash scripts/db-reset.sh
#
# Pré-requisitos: docker compose up -d (Postgres ouvindo em :54322)
# =============================================================================
set -euo pipefail

CONTAINER="oficinapro-supabase-db"
DB_NAME="postgres"
DB_USER="postgres"
MIGRATIONS_DIR="$(cd "$(dirname "$0")/.." && pwd)/supabase/migrations"
SEED_FILE="$(cd "$(dirname "$0")/.." && pwd)/supabase/seed.sql"

if ! docker ps --format '{{.Names}}' | grep -q "^${CONTAINER}$"; then
  echo "❌ Container ${CONTAINER} não está em execução."
  echo "   Rode primeiro: docker compose up -d"
  exit 1
fi

echo "🧨  Dropping public schema..."
docker exec "${CONTAINER}" psql -U "${DB_USER}" -d "${DB_NAME}" -c "DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public; GRANT ALL ON SCHEMA public TO public;"

echo "📂  Aplicando migrations em ${MIGRATIONS_DIR}..."
if [ -d "${MIGRATIONS_DIR}" ] && [ -n "$(ls -A "${MIGRATIONS_DIR}" 2>/dev/null)" ]; then
  for f in "${MIGRATIONS_DIR}"/*.sql; do
    echo "   → $(basename "$f")"
    docker exec -i "${CONTAINER}" psql -U "${DB_USER}" -d "${DB_NAME}" -v ON_ERROR_STOP=1 < "$f"
  done
else
  echo "   (nenhuma migration encontrada — track be-supabase-bff deve criá-las)"
fi

if [ -f "${SEED_FILE}" ]; then
  echo "🌱  Aplicando seed.sql..."
  docker exec -i "${CONTAINER}" psql -U "${DB_USER}" -d "${DB_NAME}" -v ON_ERROR_STOP=1 < "${SEED_FILE}"
else
  echo "   (seed.sql não encontrado — pulando)"
fi

echo "✅  Banco resetado com sucesso."
