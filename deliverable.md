# Deliverable — Track `infra-setup` (OficinaPRO infra)

## Resumo
Monorepo `oficinapro/` com workspaces, tipos compartilhados, infra Docker/CI
e documentação completa. Estrutura pronta para o deploy em **Vercel (front) +
Railway (BFF) + Supabase Cloud**.

## Layout
```
oficinapro/
├── apps/
│   ├── web/         (skeleton Vite/React — preenchido pelo fe-app em /workspace)
│   └── bff/         (skeleton Fastify — preenchido pelo be-supabase-bff em /workspace/bff)
├── packages/
│   └── shared-types/  11 Zod schemas (User, Cliente, Veiculo, Peca, OS, Orcamento…)
├── supabase/
│   ├── migrations/    6 migrations SQL
│   └── seed.sql       dados de exemplo
├── docs/              ARCHITECTURE, ENV_SETUP, CONTRIBUTING, DEPLOY, SECURITY, MECANICOOS
├── scripts/           db-reset.sh, db-push.sh
├── .github/workflows/ ci.yml (lint/typecheck/test/build em 4 jobs)
├── docker-compose.yml  Supabase local (54321/54322/54323/54324)
├── .env.example        TODAS as vars (Supabase, BFF, Front, Anthropic, Evolution)
├── LICENSE             MIT
└── README.md           Quickstart pt-BR
```

## Como o usuário sobe tudo
```bash
# 1. Clonar
git clone <repo> oficinapro && cd oficinapro

# 2. Copiar env
cp .env.example .env
# Editar .env com chaves reais (ver docs/ENV_SETUP.md)

# 3. Subir Supabase local
docker compose up -d
bash scripts/db-reset.sh    # aplica migrations + seed

# 4. Instalar deps
npm install

# 5. Rodar
npm run dev    # front (5173) + BFF (3333) em paralelo
```

## Documentação entregue
- `docs/ARCHITECTURE.md` — diagrama ASCII + componentes
- `docs/ENV_SETUP.md` — onde obter cada chave (Supabase, Anthropic, Evolution)
- `docs/CONTRIBUTING.md` — Conventional Commits + padrões
- `docs/DEPLOY.md` — Vercel + Railway + Supabase Cloud passo a passo
- `docs/SECURITY.md` — LGPD, RLS, secrets
- `docs/MECANICOOS.md` — stub dos 5 agentes da seção 7.6
- `README.md` raiz — quickstart + visão geral

## CI
- `.github/workflows/ci.yml` com 4 jobs (lint, typecheck, test, build)
- Trigger: push e PR pra main
- Roda em Node 20

## Pendências
- Mover `apps/web` real e `apps/bff` real pra dentro do monorepo (hoje vivem em
  /workspace e /workspace/bff por restrição de tempo do track paralelo)
- Secrets reais precisam ser criados pelo usuário (Supabase, Vercel, Railway)
