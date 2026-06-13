# OficinaPRO — Back-end (Supabase + BFF Node/Fastify)

Este repositório contém a camada de dados e API do **OficinaPRO**, conforme a
especificação em `attachments/especificacao-ecossistema-oficinapro-mecanicoos.md`.

```
.
├── supabase/                 # Schema, migrations, seeds e testes RLS
│   ├── migrations/           # 0001..0006 — SQL puro, versionado, reversível
│   ├── seed.sql              # Dados de demonstração
│   └── tests/                # RLS smoke tests
├── bff/                      # BFF (Backend-for-Frontend) em Node + Fastify + TS
│   ├── src/
│   │   ├── config/           # env (Zod), logger (Pino)
│   │   ├── db/               # Kysely + tipos + cliente Supabase Admin
│   │   ├── middleware/       # auth (JWT), error handler
│   │   ├── modules/          # auth, clientes, veiculos, os, pecas, orcamentos,
│   │   │                     # financeiro, agendamentos, approval-queue, health
│   │   ├── app.ts            # bootstrap Fastify + OpenAPI
│   │   └── server.ts         # entrypoint
│   ├── tests/                # Vitest (state machine, schemas, integration)
│   ├── .env.example
│   └── package.json
├── docker-compose.yml        # Postgres 15 (alternativa a `supabase start`)
└── README.md                 # este arquivo
```

## Stack & decisões

| Camada | Escolha | Justificativa |
|---|---|---|
| Banco | **Supabase (Postgres 15)** | Auth + RLS + PostgREST + Storage + Realtime em um único serviço; reduz ops. |
| ORM/query builder | **Kysely** (vs. Drizzle) | Schema é gerenciado por SQL autoritativo (migrations) — Kysely é um query builder puro que **não duplica** a definição do schema (Drizzle exigiria). Tipos manuais em `src/db/types.ts` mantidos em sincronia com as migrations. |
| Validação | **Zod** | Schemas reutilizáveis; gera tipos TS via `z.infer`; integração com o error handler central. |
| Logs | **Pino** (com `pino-pretty` em dev) | Estruturados em JSON em produção, request id, low overhead. |
| HTTP | **Fastify** | Performance, ecosystem (Swagger, JWT, CORS, Helmet). |
| Testes | **Vitest** | Velocidade, mesma sintaxe do Jest, suporte nativo a TS. |
| Migrations | **SQL puro** (sem ORM migration tool) | Versionado em `supabase/migrations/`; reversível (cada migration tem bloco implícito em transação); compatível com `supabase db push` / `supabase db reset`. |

## Rodando localmente

### 1. Subir o Supabase local (recomendado)

A abordagem oficial é o Supabase CLI. Em um diretório de projeto:

```bash
# Instalar CLI
brew install supabase/tap/supabase   # ou curl -L https://raw.githubusercontent.com/supabase/cli/main/install.sh | sh

# Inicializar (uma vez)
supabase init

# Copiar a pasta supabase/ deste repo para o seu projeto
cp -R /workspace/supabase/* ./supabase/

# Subir o stack completo (Postgres + GoTrue + PostgREST + Studio etc.)
supabase start
```

Isso aplica **todas as migrations** (`0001..0006`) e o `seed.sql` automaticamente.
Aguarde até ver as URLs de cada serviço.

```bash
# Conferir URL do Postgres e chaves
supabase status
```

Você vai precisar de:
- `API URL` (algo como `http://127.0.0.1:54321`)
- `service_role key` (em `service_role` secret)
- `anon key`
- `JWT Secret` (em `JWT_SECRET` no `.env`/`supabase/.env`)

### 2. Alternativa: apenas Postgres via Docker

Se preferir rodar apenas o Postgres para validar SQL/RLS:

```bash
docker compose up -d
# Postgres disponível em 127.0.0.1:5432 (user=postgres, pass=postgres, db=postgres)
# IMPORTANTE: o schema `auth` não existirá — copie manualmente as migrations
# e o seed com `psql -f` (a seed referencia `auth.users`).
```

### 3. Configurar o BFF

```bash
cd bff
cp .env.example .env
# Edite .env com os valores de `supabase status` (SUPABASE_URL, *_KEY, JWT_SECRET)
npm install
```

### 4. Rodar o BFF

```bash
# Dev (hot reload)
npm run dev

# Build + start (produção)
npm run build
npm start
```

O BFF sobe em `http://127.0.0.1:3001`. Documentação OpenAPI em
`http://127.0.0.1:3001/docs`.

### 5. Testes

```bash
# Testes unitários (state machine, schemas, errors)
npm test

# Lint
npm run lint

# Build
npm run build
```

### 6. Testes de integração (requer Postgres real)

Os testes em `tests/os-*.integration.test.ts` rodam contra um Postgres
real (Supabase local ou qualquer Postgres 15 com as migrations aplicadas).

```bash
INTEGRATION_DATABASE_URL=postgres://postgres:postgres@127.0.0.1:54322/postgres \
  npm test
```

Cenários cobertos pelos testes de integração:

- **Atomicidade de reservas (regra crítica 6.6.3)**: 2 OSs simultâneas
  competindo pela última peça disponível — apenas 1 vence; nenhuma reserva
  parcial é persistida.
- **Fluxo completo da OS**: criar → aprovar → em_andamento →
  aguardando_retirada → concluir, com baixa de estoque e geração de
  lançamento financeiro.

## Endpoints principais

| Método | Rota | Descrição | Permissão |
|---|---|---|---|
| GET    | `/health` | Liveness/readiness | público |
| POST   | `/auth/login` | Login (proxy Supabase) | público |
| GET    | `/auth/me` | Perfil + oficina | autenticado |
| GET    | `/auth/admin-ping` | Ping restrito a admin | admin |
| CRUD   | `/clientes` | Clientes | autenticado |
| CRUD   | `/veiculos` | Veículos | autenticado |
| GET    | `/veiculos/:id/historico` | Histórico de proprietários | autenticado |
| CRUD   | `/pecas` | Estoque | autenticado |
| GET    | `/os` | Lista OS | autenticado |
| POST   | `/os` | **Cria OS + reserva atômica** | autenticado |
| GET    | `/os/:id` | Detalhe (itens + timeline + reservas) | autenticado |
| PATCH  | `/os/:id/transition` | Transição de estado | autenticado |
| POST   | `/os/:id/concluir` | Conclui (baixa estoque + financeiro) | autenticado |
| POST   | `/orcamentos` | Cria orçamento | **admin** |
| POST   | `/orcamentos/:id/versao` | Nova versão | **admin** |
| POST   | `/orcamentos/:id/enviar` | Gera código de validação | **admin** |
| POST   | `/orcamentos/:id/aprovar` | Aprova com código | **admin** |
| CRUD   | `/financeiro/lancamentos` | Lançamentos financeiros | **admin** |
| CRUD   | `/agendamentos` | Agendamentos | autenticado |
| CRUD   | `/approval-queue` | Fila do MecânicoOS | **admin** |

## Modelo de dados (resumo)

Ver `supabase/migrations/0001..0006` para o DDL completo.

- **profiles** ↔ `auth.users` (Supabase Auth) — multi-tenant via `oficina_id`
- **oficinas** — tenant raiz
- **clientes** — flags LGPD
- **veiculos** + **veiculo_historico_proprietarios** — preserva histórico
  mesmo após transferência (regra 6.5.4 / 6.8)
- **pecas** — estoque, com `margem_saude` calculado
- **ordens_servico** + **os_itens** + **os_timeline** — máquina de 7 estados
- **orcamentos** + **orcamento_itens** — versionamento + aprovação legal
  (IP + timestamp + código)
- **financeiro_lancamentos** — entrada/saída, vinculado a OS
- **agendamentos** — agenda da oficina
- **reservas_estoque** — UNIQUE INDEX parcial garante **atomicidade**
  (uma reserva ativa por peca+os)
- **approval_queue** + **agent_executions_log** + **automation_settings** +
  **import_history** — filas/logs do MecânicoOS

## RLS (Row Level Security)

Políticas em `supabase/migrations/0001..0005`. Helper central:

```sql
create function public.get_my_oficina_id() returns uuid ...;
create function public.get_my_role() returns text ...;
create function public.is_admin() returns boolean ...;
```

Regras principais (regra 6.5.10):

- **Admin** da oficina vê tudo da própria oficina.
- **Operacional** NÃO vê:
  - `financeiro_lancamentos`
  - `orcamentos` (apenas admin)
  - `automation_settings`
  - `approval_queue`
  - `import_history`
  - `agent_executions_log`
  - `profiles` de outros (vê só o próprio)

Smoke tests manuais em `supabase/tests/rls_policies.test.sql`.

## Variáveis de ambiente (BFF)

Veja `bff/.env.example`. As mais importantes:

| Var | Descrição |
|---|---|
| `SUPABASE_URL` | URL do projeto Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave admin — **NUNCA expor ao front** |
| `SUPABASE_ANON_KEY` | Chave pública (opcional, usada em validação) |
| `SUPABASE_JWT_SECRET` | Mesmo secret do `JWT_SECRET` do GoTrue |
| `USE_SERVICE_ROLE` | `true` para o BFF usar service role (recomendado) |
| `BFF_PORT` | Porta HTTP (default 3001) |
| `CORS_ORIGIN` | Origens permitidas (CSV ou `*`) |

## Comandos úteis

```bash
# Resetar banco local (apaga tudo, reaplica migrations + seed)
supabase db reset

# Aplicar migrations em ambiente remoto
supabase db push

# Ver status do stack
supabase status

# Ver logs do BFF
npm run dev
```
