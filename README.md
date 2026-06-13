# OficinaPRO + MecânicoOS

> Ecossistema de **gestão** e **automação inteligente** para pequenas oficinas mecânicas no Brasil.
> O OficinaPRO é a "cabine de comando" visual e operacional; o MecânicoOS é o "motor" de
> automação que roda por trás, propondo e executando ações com aprovação humana.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Node 20+](https://img.shields.io/badge/node-%E2%89%A520-339933)](https://nodejs.org)
[![npm workspaces](https://img.shields.io/badge/npm-workspaces-CB3837)](https://docs.npmjs.com/cli/v10/using-npm/workspaces)

---

## 📋 Visão geral

O projeto é um **monorepo npm** com três espaços de trabalho:

| Workspace | Stack | Responsabilidade |
|---|---|---|
| `apps/web`     | React + Vite + TypeScript | SPA do OficinaPRO (gestão, OS, estoque, financeiro, agenda). |
| `apps/bff`     | Node.js + Fastify + TypeScript | BFF: rotas REST, validação com Zod, integrações (Supabase, WhatsApp, Anthropic). |
| `packages/shared-types` | TypeScript + Zod | Tipos de domínio compartilhados (single source of truth) e schemas de validação. |

O **banco de dados** roda em **PostgreSQL via Supabase** (local em Docker, cloud em produção).
O **MecânicoOS** (sistema multi-agente de IA) é construído em cima do mesmo banco e expõe
suas ações como uma **fila de aprovações** dentro do OficinaPRO — sempre com _human-in-the-loop_.

Para o diagrama de componentes e a visão arquitetural completa, veja [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md).
A especificação de produto está em [`attachments/`](./attachments/) (versão mantida pelo time de produto).

---

## 🧱 Stack

- **Front-end:** React 18 + Vite 5 + React Router 6
- **Back-end:** Node.js 20 + Fastify 5 + TypeScript 5
- **Banco:** PostgreSQL 15 (Supabase local / cloud)
- **Validação:** [Zod](https://zod.dev) — schemas em `packages/shared-types`
- **Cache / filas:** Redis (planejado para o MecânicoOS)
- **IA:** Anthropic Claude (Haiku para tarefas frequentes, Sonnet para decisões complexas)
- **WhatsApp:** Evolution API (planejado para o Agente de Comunicação)
- **Containerização:** Docker Compose (dev local) + Railway/Vercel (prod)

---

## ✅ Pré-requisitos

Antes de começar, garanta que você tem:

| Ferramenta | Versão   | Para quê                              |
|------------|----------|---------------------------------------|
| **Node.js**  | ≥ 20.0   | Runtime do BFF e tooling              |
| **npm**      | ≥ 10.0   | Gerenciador de pacotes e workspaces   |
| **Docker**   | ≥ 24.0   | Subir Supabase local                  |
| **Git**      | ≥ 2.30   | Versão + Conventional Commits         |

> **Dica:** rode `node -v && npm -v && docker -v` antes de tudo.

---

## 🚀 Setup passo a passo

```bash
# 1. Clone o repositório
git clone https://github.com/sua-org/oficinapro.git
cd oficinapro

# 2. Copie as variáveis de ambiente e preencha (chaves Supabase, Anthropic…)
cp .env.example .env

# 3. Instale as dependências (workspaces)
npm install

# 4. Suba o Supabase local (Postgres + Studio + Storage)
docker compose up -d

# 5. Aplique migrations + seed
npm run db:reset

# 6. Suba web + bff em paralelo
npm run dev
```

Pronto! Agora você tem:

| Serviço               | URL                                   |
|-----------------------|---------------------------------------|
| Front-end (Vite)      | http://localhost:5173                 |
| BFF (Fastify)         | http://localhost:3333                 |
| Supabase Studio       | http://localhost:54321                |
| Inbucket (e-mails)    | http://localhost:54325                |

---

## 📁 Estrutura de pastas

```
oficinapro/
├── apps/
│   ├── web/                      # Front-end React (track fe-app)
│   └── bff/                      # Back-end Fastify (track be-supabase-bff)
├── packages/
│   └── shared-types/             # Zod schemas + tipos TS compartilhados
├── supabase/
│   ├── migrations/               # SQL migrations
│   └── seed.sql                  # Seed (desenvolvimento)
├── docs/                         # Documentação do projeto
│   ├── ARCHITECTURE.md
│   ├── CONTRIBUTING.md
│   ├── DEPLOY.md
│   ├── SECURITY.md
│   ├── MECANICOOS.md
│   └── ENV_SETUP.md
├── scripts/
│   ├── db-reset.sh               # npm run db:reset
│   └── db-push.sh                # npm run db:push
├── .github/
│   └── workflows/ci.yml          # Lint, typecheck, test, build
├── docker-compose.yml            # Stack Supabase local
├── .env.example                  # TODAS as variáveis necessárias
├── package.json                  # Workspace root
├── tsconfig.base.json
└── README.md
```

---

## 🧰 Scripts úteis

| Script                  | O que faz                                                       |
|-------------------------|-----------------------------------------------------------------|
| `npm run dev`           | Sobe `web` (5173) e `bff` (3333) em paralelo                    |
| `npm run dev:web`       | Sobe só o front-end                                             |
| `npm run dev:bff`       | Sobe só o BFF                                                   |
| `npm run build`         | Faz build de todos os workspaces                                |
| `npm run lint`          | Roda ESLint em todos os workspaces                              |
| `npm run typecheck`     | Roda `tsc --noEmit` em todos os workspaces                     |
| `npm run test`          | Roda Vitest em todos os workspaces                              |
| `npm run db:reset`      | Drop + migrations + seed no Supabase local                      |
| `npm run db:push`       | Aplica apenas as migrations pendentes                           |
| `npm run format`        | Roda Prettier em todo o repo                                    |
| `npm run clean`         | Remove `node_modules` e `dist/` de todos os workspaces          |

---

## 🤝 Como contribuir

Seguimos **Conventional Commits** e **Pull Requests** com revisão obrigatória.

```bash
# exemplo de fluxo
git checkout -b feat/bff-os-create-endpoint
git commit -m "feat(bff): add POST /os endpoint with Zod validation"
git push origin feat/bff-os-create-endpoint
# abra o PR e aguarde o CI verde + 1 aprovação
```

Veja os detalhes em [`docs/CONTRIBUTING.md`](./docs/CONTRIBUTING.md).

---

## 📚 Documentação adicional

- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — Componentes, fluxos, integrações
- [`docs/ENV_SETUP.md`](./docs/ENV_SETUP.md) — Onde obter cada chave do `.env`
- [`docs/DEPLOY.md`](./docs/DEPLOY.md) — Deploy em Vercel (front) + Railway (BFF) + Supabase Cloud
- [`docs/SECURITY.md`](./docs/SECURITY.md) — LGPD, RLS, segredos, boas práticas
- [`docs/MECANICOOS.md`](./docs/MECANICOOS.md) — Sistema multi-agente (stub para o futuro)
- [`docs/CONTRIBUTING.md`](./docs/CONTRIBUTING.md) — Padrões de código, PRs, commits

---

## 🔒 Segurança

Encontrou uma vulnerabilidade? **Não abra issue pública.** Envie um e-mail
para `security@oficinapro.app` (ou o canal definido em [`docs/SECURITY.md`](./docs/SECURITY.md)).
Veja a política completa de segurança em [`docs/SECURITY.md`](./docs/SECURITY.md).

---

## 📄 Licença

Distribuído sob a licença **MIT**. Veja [`LICENSE`](./LICENSE) para o texto completo.

```
MIT License

Copyright (c) 2026 OficinaPRO contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction…
```

---

<p align="center">
  Feito com ☕ e graxa no Brasil — <strong>pt-BR</strong> por padrão.
</p>
