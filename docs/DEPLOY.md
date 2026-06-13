# Deploy — OficinaPRO + MecânicoOS

> Guia prático para colocar o ecossistema em produção.
> Stack recomendada: **Vercel** (front) + **Railway** (BFF) + **Supabase Cloud** (DB).

---

## 0. Visão geral

| Componente            | Plataforma         | Por quê                                          |
|-----------------------|--------------------|--------------------------------------------------|
| `apps/web`            | **Vercel**         | SPA Vite, deploy via Git, preview por PR, edge.  |
| `apps/bff`            | **Railway**        | Suporta processos Node longos, Postgres nativo.  |
| `packages/shared-types` | npm workspace     | Build implícito no CI; não precisa deploy.       |
| `supabase/migrations` | **Supabase Cloud** | Migrations aplicadas via CLI ou dashboard.      |
| Docker volumes        | Railway (Redis)    | Cache/filas para o MecânicoOS.                   |

> **Pré-requisitos:** contas em Vercel, Railway e Supabase, e o CLI
> `supabase` instalado localmente (`brew install supabase/tap/supabase`).

---

## 1. Supabase Cloud (banco de dados)

### 1.1 Provisionar

1. Crie um projeto em [app.supabase.com](https://app.supabase.com).
   - **Região:** escolha a mais próxima dos usuários brasileiros
     (`South America (São Paulo)`).
   - **Plano:** `Free` é suficiente para começar; `Pro` quando passar
     de ~500 MB de dados ou precisar de backups PITR.
2. Guarde:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (⚠️ guardar em local seguro)
   - `SUPABASE_DB_URL` (URI do Postgres, em **Settings → Database**)

### 1.2 Aplicar migrations

```bash
# uma vez por ambiente
supabase link --project-ref <SEU_REF>
supabase db push   # equivalente a `npm run db:push`
```

Ou pelo dashboard: **SQL Editor → New query → cole a migration → Run**.

### 1.3 Habilitar Row Level Security (RLS)

Após as tabelas existirem, habilite RLS em **todas** as tabelas de
negócio e crie policies por papel (`admin` vs `operacional`).
Detalhes em [`SECURITY.md`](./SECURITY.md).

---

## 2. Vercel (front-end)

### 2.1 Conectar repositório

1. Acesse [vercel.com/new](https://vercel.com/new) e importe o repositório.
2. **Project name:** `oficinapro-web` (ou similar).
3. **Framework Preset:** Vite.
4. **Root Directory:** `apps/web` (ajuste se a Vercel não detectar).
5. **Build Command:** `npm run build:web --workspace=@oficinapro/web`
   (ou simplesmente `npm run build --workspace=@oficinapro/web`).
6. **Output Directory:** `dist`.

### 2.2 Variáveis de ambiente

Em **Project Settings → Environment Variables**:

| Variável                | Valor                              | Ambiente            |
|-------------------------|------------------------------------|---------------------|
| `VITE_SUPABASE_URL`     | `https://<ref>.supabase.co`        | Production, Preview |
| `VITE_SUPABASE_ANON_KEY`| (anon key)                         | Production, Preview |
| `VITE_BFF_URL`          | URL pública do BFF na Railway      | Production, Preview |
| `VITE_APP_ENV`          | `production`                       | Production          |

> **Dica:** a Vercel gera uma URL de preview por PR. Use isso para QA.

### 2.3 Domínio customizado

- Adicione seu domínio (ex.: `app.oficinapro.com.br`) em
  **Project Settings → Domains**.
- Ative **Automatic HTTPS** (certificado Let's Encrypt automático).

---

## 3. Railway (BFF)

### 3.1 Provisionar

1. Acesse [railway.app](https://railway.app) → **New Project → Deploy from GitHub**.
2. Selecione o repositório.
3. **Service name:** `oficinapro-bff`.
4. **Root Directory:** `apps/bff` (ajuste o _Path_ no Railway).
5. **Build Command:** `npm install && npm run build --workspace=@oficinapro/bff`
   (ou direto: `cd ../.. && npm install && npm run build:bff`).
6. **Start Command:** `npm run start --workspace=@oficinapro/bff`
   (aponta para `node dist/server.js`).

### 3.2 Variáveis de ambiente

| Variável                        | Valor                                  |
|---------------------------------|----------------------------------------|
| `BFF_PORT`                      | `3333` (Railway mapeia automaticamente)|
| `BFF_NODE_ENV`                  | `production`                           |
| `BFF_CORS_ORIGIN`               | URL de produção do front (Vercel)      |
| `BFF_SUPABASE_URL`              | (mesma do Supabase Cloud)              |
| `BFF_SUPABASE_SERVICE_ROLE_KEY` | (service role key)                     |
| `ANTHROPIC_API_KEY`             | (quando ativar o MecânicoOS)           |

> Use **Railway Secrets** (não _Variables_) para chaves sensíveis.

### 3.3 Healthcheck

Configure a Railway para fazer healthcheck em `/health` (o endpoint já
existe no esqueleto do BFF).

---

## 4. Redis (filas / cache)

Quando o MecânicoOS entrar em produção:

1. Crie um serviço **Redis** no Railway.
2. Injete a `REDIS_URL` no BFF.
3. Use `bullmq` ou similar para filas de agentes.

---

## 5. CI / CD

O workflow em `.github/workflows/ci.yml` já cobre:

- Lint
- Typecheck
- Test
- Build

Para deploy **contínuo**:

1. **Vercel:** automático em push na `main` (configurado pela integração).
2. **Railway:** automático em push na `main` (configurável em
   **Settings → Source → Auto Deploy**).

### 5.1 Ambientes separados

Recomendação:

| Branch    | Ambiente    | Banco            | URL               |
|-----------|-------------|------------------|-------------------|
| `main`    | produção    | Supabase _prod_  | `app.oficinapro.com.br` |
| `staging` | homologação | Supabase _stg_   | `staging.oficinapro.com.br` |
| `feat/*`  | preview     | Supabase _dev_   | `<PR>.vercel.app` |

---

## 6. Checklist final de deploy

- [ ] Supabase: projeto criado, region OK, RLS habilitado em todas as tabelas.
- [ ] Supabase: migrations aplicadas, seed rodado (se aplicável).
- [ ] Vercel: front conectado, envs setadas, build verde.
- [ ] Railway: BFF conectado, envs setadas (incluindo `SERVICE_ROLE_KEY`), healthcheck 200.
- [ ] Domínio customizado configurado (front) + CORS no BFF aponta para ele.
- [ ] Sentry (opcional) recebendo eventos de front e BFF.
- [ ] Backup automático do Supabase ativado (plano Pro).
- [ ] `npm run db:reset` em produção **NÃO** deve estar disponível
      (a Railway tem `BFF_NODE_ENV=production`; nosso script verifica
      `docker ps` local e não roda em prod).

---

## 7. Rollback

- **Vercel:** **Deployments → ⋯ → Promote to Production** em uma release anterior.
- **Railway:** **Deployments → Rollback** na lista de _releases_.
- **Supabase:** a CLI tem `supabase db reset --linked` (cuidado em prod).
  Para migrations, prefira **criar uma migration reversa** do que resetar.

---

## 8. Custos estimados (MVP)

| Serviço       | Custo aproximado / mês       | Observação                              |
|---------------|------------------------------|------------------------------------------|
| Vercel Free   | US$ 0                        | Limite de 100 GB de banda, OK p/ early. |
| Vercel Pro    | US$ 20 / usuário             | Quando precisar de WAF/analytics.       |
| Railway Hobby | US$ 5 + uso                  | Começa em ~US$ 5.                       |
| Supabase Free | US$ 0                        | 500 MB DB, 1 GB storage, 2 GB bandwidth.|
| Supabase Pro  | US$ 25                       | 8 GB DB, 100 GB bandwidth.              |
| Anthropic     | variável                     | Controlado por `ANTHROPIC_BUDGET_USD`.  |

**Total mínimo:** US$ 5 a US$ 30/mês. Com clientes pagando (SaaS),
o break-even vem cedo.
