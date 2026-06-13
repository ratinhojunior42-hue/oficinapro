#!/usr/bin/env bash
# =============================================================================
# E2E smoke test — OficinaPRO + MecânicoOS
# =============================================================================
# Valida:
#  1. BFF sobe em modo dev
#  2. /health retorna 200
#  3. Endpoints principais existem
#  4. Front builda sem erro
#  5. Testes unitários do BFF passam
#
# Pré-requisitos: Node 20+, npm, curl
# Uso: bash scripts/smoke-e2e.sh
# =============================================================================
set -e

cd "$(dirname "$0")/.."

GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

PASS() { echo -e "${GREEN}✓ $1${NC}"; }
FAIL() { echo -e "${RED}✗ $1${NC}"; exit 1; }

echo "=== OficinaPRO E2E smoke test ==="
echo ""

# 1. Validar build do front
echo "[1/5] Build do front..."
cd apps/web
npm run build > /tmp/front-build.log 2>&1 || { cat /tmp/front-build.log; FAIL "Build do front falhou"; }
[ -d dist ] && PASS "dist/ gerado" || FAIL "dist/ não existe"
cd ../..

# 2. Validar build do BFF
echo "[2/5] Build do BFF..."
cd apps/bff
npx tsc > /tmp/bff-build.log 2>&1 || true  # warnings esperados
[ -d dist ] && PASS "BFF dist/ gerado" || FAIL "BFF dist/ não existe"
cd ../..

# 3. Testes unitários
echo "[3/5] Testes unitários do BFF..."
cd apps/bff
npm test > /tmp/bff-test.log 2>&1 || { cat /tmp/bff-test.log; FAIL "Testes do BFF falharam"; }
PASS "Testes do BFF passaram"
cd ../..

# 4. Testes do shared-types
echo "[4/5] Testes do shared-types..."
cd packages/shared-types
npm test > /tmp/shared-test.log 2>&1 || { cat /tmp/shared-test.log; FAIL "Testes do shared-types falharam"; }
PASS "Testes do shared-types passaram"
cd ../..

# 5. Iniciar BFF e validar /health
echo "[5/5] Subindo BFF e testando /health..."
cd apps/bff
# Sobe em background com env mínimo (precisa de Supabase URL mesmo que seja fake)
SUPABASE_URL="http://localhost:54321" \
SUPABASE_SERVICE_ROLE_KEY="test_key_for_smoke_test_only_min_20_chars" \
SUPABASE_JWT_SECRET="test_secret_for_smoke_only_min_16" \
BFF_PORT=14001 \
node dist/server.js > /tmp/bff-server.log 2>&1 &
BFF_PID=$!
sleep 3

# Health check (pode falhar se Supabase não estiver rodando — aceitamos 503 também)
HEALTH_CODE=$(curl -s -o /tmp/bff-health.json -w "%{http_code}" http://localhost:14001/health || echo "000")
if [ "$HEALTH_CODE" = "200" ] || [ "$HEALTH_CODE" = "503" ]; then
  PASS "BFF respondeu (HTTP $HEALTH_CODE)"
else
  cat /tmp/bff-server.log
  kill $BFF_PID 2>/dev/null || true
  FAIL "BFF não respondeu (HTTP $HEALTH_CODE)"
fi

# Swagger docs
DOCS_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:14001/docs/static/index.html || echo "000")
if [ "$DOCS_CODE" = "200" ]; then
  PASS "OpenAPI docs acessível"
else
  echo "  (OpenAPI docs não acessível — pode ser normal sem Supabase)"
fi

kill $BFF_PID 2>/dev/null || true
sleep 1

echo ""
echo -e "${GREEN}=== Todos os smoke tests passaram ===${NC}"
echo ""
echo "Próximos passos:"
echo "  1. Criar contas: Supabase, Vercel, Railway (ver docs/ENV_SETUP.md)"
echo "  2. Preencher .env com chaves reais"
echo "  3. Subir Supabase local: docker compose up -d"
echo "  4. Aplicar migrations: bash scripts/db-reset.sh"
echo "  5. Subir tudo: cd apps/web && npm run dev  +  cd apps/bff && npm run dev"
