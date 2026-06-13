# Setup de Variáveis de Ambiente

> Onde obter cada chave definida em [`.env.example`](../.env.example).

Copie o arquivo de exemplo para `.env` antes de começar:

```bash
cp .env.example .env
```

> ⚠️ **Nunca** commite o `.env` real. O arquivo já está no `.gitignore`.

---

## 1. Supabase (PostgreSQL + Auth + Storage)

Você tem **duas opções**: Supabase Cloud (recomendado em produção) ou
Supabase local (Docker Compose, ótimo para dev).

### 1.1 Supabase Cloud

1. Crie um projeto em [app.supabase.com](https://app.supabase.com).
2. Após o provisionamento, vá em **Project Settings → API**.
3. Copie:
   - **Project URL** → `SUPABASE_URL`
   - **`anon` public key** → `SUPABASE_ANON_KEY` e `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` (no front).
   - **`service_role` key** → `SUPABASE_SERVICE_ROLE_KEY` e `BFF_SUPABASE_SERVICE_ROLE_KEY` (no BFF, **nunca** no front).
4. A URL de conexão Postgres está em **Project Settings → Database →
   Connection string → URI**. Cole em `SUPABASE_DB_URL`.

### 1.2 Supabase local (Docker)

1. Suba o stack: `docker compose up -d`.
2. Acesse o **Studio** em [http://localhost:54321](http://localhost:54321).
3. Vá em **Settings → API** e copie as chaves (o `docker-compose.yml`
   já injeta defaults válidos, mas você pode gerar novas).
4. `SUPABASE_URL=http://localhost:54321`.
5. `SUPABASE_DB_URL=postgresql://postgres:postgres@localhost:54322/postgres`.

---

## 2. BFF (Back-end For Front-end)

| Variável                  | Exemplo (dev)                       | Notas |
|---------------------------|-------------------------------------|-------|
| `BFF_PORT`                | `3333`                              | Porta do Fastify. |
| `BFF_NODE_ENV`            | `development`                       | `production` em prod. |
| `BFF_CORS_ORIGIN`         | `http://localhost:5173`             | Origem permitida do front. Em prod, a URL do Vercel. |
| `BFF_SUPABASE_URL`        | mesma de `SUPABASE_URL`             | URL do Supabase. |
| `BFF_SUPABASE_SERVICE_ROLE_KEY` | mesma de `SUPABASE_SERVICE_ROLE_KEY` | ⚠️ NUNCA exponha no front. |

---

## 3. Front-end (Vite)

> Variáveis expostas ao browser DEVEM começar com `VITE_` (regra do Vite).
> Tudo que **não** tiver esse prefixo fica disponível **apenas** no BFF.

| Variável                  | Exemplo (dev)                       |
|---------------------------|-------------------------------------|
| `VITE_SUPABASE_URL`       | `http://localhost:54321`            |
| `VITE_SUPABASE_ANON_KEY`  | (anon key do Supabase)              |
| `VITE_BFF_URL`            | `http://localhost:3333`             |
| `VITE_APP_ENV`            | `development`                       |

Em produção (Vercel), configure as mesmas variáveis no painel do
projeto, com os valores de produção.

---

## 4. Anthropic (Claude)

Usado pelo MecânicoOS no futuro. Não é necessário para o MVP do OficinaPRO.

1. Crie uma conta em [console.anthropic.com](https://console.anthropic.com).
2. Vá em **Settings → API Keys** e gere uma chave.
3. Cole em `ANTHROPIC_API_KEY`.
4. Os nomes de modelo são editáveis (default `claude-haiku-4-5` e
   `claude-sonnet-4-5`).
5. `ANTHROPIC_BUDGET_USD` é um **limite de segurança** — implemente
   um circuit-breaker no BFF que recuse chamadas acima do valor.

---

## 5. Evolution API (WhatsApp) — futuro

Quando o Agente de Comunicação entrar em produção:

1. Provisione uma instância da [Evolution API](https://doc.evolution-api.com/).
2. `EVOLUTION_API_URL` = URL base da API (ex.: `https://api.evolution.com`).
3. `EVOLUTION_API_KEY` = chave global definida no painel da Evolution.
4. `EVOLUTION_INSTANCE` = nome da instância da oficina
   (ex.: `oficinapro-acme`).

> Para testes locais, há imagens Docker não-oficiais — preferir SaaS
> gerenciado em produção.

---

## 6. FIPE / Placa — futuro

Preenchimento automático de dados do veículo pela placa.

| Variável     | Notas                                  |
|--------------|----------------------------------------|
| `FIPE_API_URL` | Endpoint base (ex.: `https://placaapi.com.br/api`). |
| `FIPE_API_KEY` | Token do provedor escolhido.          |

A seleção do provedor será feita no track `be-supabase-bff`.

---

## 7. Observabilidade (opcional)

| Variável         | Uso                                                |
|------------------|----------------------------------------------------|
| `SENTRY_DSN_WEB` | DSN do Sentry para o front (Vite).                 |
| `SENTRY_DSN_BFF` | DSN do Sentry para o BFF (Fastify).                |

Para gerar um DSN: [sentry.io](https://sentry.io) → New Project → Client
Keys → DSN.

---

## 8. Checklist rápido de `.env` mínimo para dev local

```env
# Supabase local (já sobe com docker compose)
SUPABASE_URL=http://localhost:54321
SUPABASE_ANON_KEY=<copie do Studio em :54321>
SUPABASE_SERVICE_ROLE_KEY=<copie do Studio em :54321>
SUPABASE_DB_URL=postgresql://postgres:postgres@localhost:54322/postgres

# BFF
BFF_PORT=3333
BFF_NODE_ENV=development
BFF_CORS_ORIGIN=http://localhost:5173
BFF_SUPABASE_URL=http://localhost:54321
BFF_SUPABASE_SERVICE_ROLE_KEY=<mesma do studio>

# Front
VITE_SUPABASE_URL=http://localhost:54321
VITE_SUPABASE_ANON_KEY=<mesma do studio>
VITE_BFF_URL=http://localhost:3333
VITE_APP_ENV=development

# Deixe vazio por enquanto
ANTHROPIC_API_KEY=
EVOLUTION_API_URL=
EVOLUTION_API_KEY=
EVOLUTION_INSTANCE=
FIPE_API_URL=
FIPE_API_KEY=
SENTRY_DSN_WEB=
SENTRY_DSN_BFF=
```

Com isso, `docker compose up -d && npm run db:reset && npm run dev`
deve funcionar ponta a ponta.
