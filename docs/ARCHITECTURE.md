# Arquitetura — OficinaPRO + MecânicoOS

> Última atualização: 2026-06-12 · Status: esqueleto (track `infra-setup`)

Este documento descreve a arquitetura **atual e pretendida** do ecossistema
OficinaPRO + MecânicoOS, os componentes em jogo e os contratos entre eles.

---

## 1. Diagrama de componentes (alto nível)

```
                          ┌────────────────────────────────────┐
                          │            USUÁRIO                 │
                          │  (tablet no balcão / celular)      │
                          └────────────────┬───────────────────┘
                                           │ HTTPS
                                           ▼
              ┌────────────────────────────────────────────────────┐
              │                  apps/web (Vite/React)             │
              │  SPA — Dashboard, OS, Clientes, Estoque,           │
              │  Financeiro, Relatórios, Agenda, Config.           │
              │  Command palette (Ctrl/Cmd+K) · tema claro/escuro  │
              └─────────────┬────────────────────┬─────────────────┘
                            │                    │
                  REST/JSON │                    │ supabase-js
                            ▼                    ▼
              ┌──────────────────────┐   ┌────────────────────────┐
              │   apps/bff (Fastify) │   │ Supabase (PostgREST /  │
              │  valida com Zod,     │   │ Realtime / Storage /   │
              │  autentica, orquestra│──►│ Auth)                  │
              │  webhooks Evolution  │   └────────────┬───────────┘
              │  e chamadas Claude   │                │
              └────────┬─────────────┘                │
                       │                              │
                       │ MCP / fila                   │
                       ▼                              ▼
              ┌────────────────────────────────────────────────────┐
              │              PostgreSQL (Supabase)                  │
              │                                                     │
              │  Tabelas de domínio:                                │
              │   oficinas, users, clientes, veiculos, pecas,       │
              │   ordens_servico, orcamentos, financeiro_lancamentos,│
              │   agendamentos, mecanicoos_*, …                     │
              │                                                     │
              │  MecânicoOS:                                        │
              │   reservas_estoque, aprovacoes_pendentes,           │
              │   agentes_log_execucao, agentes_configuracao        │
              └─────────────────────────────────────────────────────┘
                              ▲
                              │
              ┌───────────────┴────────────────┐
              │   MecânicoOS (multi-agente)    │
              │  ┌─────────────────────────┐   │
              │  │ Agente Orçamentos       │   │
              │  │ Agente Estoque/Reposição│   │
              │  │ Agente Agenda/Conflitos │   │
              │  │ Agente Comunicação (WA) │   │
              │  │ Agente Cobrança         │   │
              │  └─────────────────────────┘   │
              │  Claude Haiku (frequente) +    │
              │  Claude Sonnet (complexo)      │
              │  Lê/escreve no PostgreSQL      │
              │  (single source of truth)      │
              └────────────────────────────────┘
                              │
                              ▼
              ┌────────────────────────────────────────────────────┐
              │         Integrações externas (futuro)              │
              │  · Evolution API (WhatsApp)                        │
              │  · Anthropic (Claude Haiku / Sonnet)               │
              │  · FIPE / Placa (preenchimento veículos)           │
              └────────────────────────────────────────────────────┘
```

---

## 2. Componentes em detalhe

### 2.1 `apps/web` — SPA React

- **Stack:** React 18 + Vite 5 + React Router 6 + TypeScript.
- **Roteamento:** client-side; SPA single-bundle (sem SSR no MVP).
- **Estado:** hooks React + Context (decidir entre TanStack Query / SWR
  quando o BFF tiver endpoints reais).
- **Acesso ao banco:** **direto** via `@supabase/supabase-js` para dados
  que o RLS pode proteger sozinho (ex.: listagens do próprio usuário);
  **via BFF** para lógica de negócio (validações, orquestrações, integrações).
- **Design system:** tipografia **Syne** (títulos/KPIs) + **DM Sans** (corpo),
  accent `#F2811D`, modo claro/escuro com toggle.
- **Performance:** atenção a paginação, virtualização de listas
  (clientes/OS) e bundle splitting por rota.

### 2.2 `apps/bff` — Back-end For Front-end

- **Stack:** Node.js 20 + Fastify 5 + TypeScript 5.
- **Responsabilidade:**
  - Endpoints REST para operações que **não cabem** no RLS do Supabase
    (cálculo de totais, transições de estado, versionamento, webhooks).
  - Validação de payloads de entrada com schemas Zod vindos de
    `@oficinapro/shared-types` (mesma definição que o front consome).
  - Integração com Anthropic (Haiku/Sonnet) para o MecânicoOS.
  - Integração com Evolution API (WhatsApp) para o Agente de Comunicação.
  - Autenticação: Supabase Auth (JWT) validado em cada request.
- **Não** deve conter regras de negócio duplicadas com o front-end —
  o front confia nos schemas Zod para feedback rápido; o BFF é a fonte.

### 2.3 `packages/shared-types` — single source of truth

- Tipos de domínio do OficinaPRO e do MecânicoOS, em TypeScript.
- **Validação runtime** com [Zod](https://zod.dev) — o tipo TS é
  inferido do schema (`z.infer<typeof schema>`), garantindo que front
  e BFF tratem os mesmos campos da mesma forma.
- Versionado independentemente no monorepo (atualmente `0.1.0`).
- Os schemas atuais cobrem: `User`, `Role`, `Oficina`, `Cliente`,
  `Veiculo`, `Peca`, `OrdemServico`, `OSStatus`, `OSItem`,
  `Orcamento`, `OrcamentoItem`, `FinanceiroLancamento`, `Agendamento`.

### 2.4 Supabase (PostgreSQL + Auth + Storage + Realtime)

- **Multi-tenant** simples: cada linha tem `oficina_id` e RLS filtra
  automaticamente pelo `auth.uid()`.
- **Auth:** Supabase Auth (e-mail/senha + magic link no MVP).
- **Storage:** anexos da OS, fotos de veículos, comprovantes de aprovação.
- **Realtime:** subscribe em `aprovacoes_pendentes` e `ordem_servico` para
  o OficinaPRO reagir a ações dos agentes.
- **Versionamento de schema:** migrations em `supabase/migrations/`
  aplicadas por `npm run db:push` / `npm run db:reset`.

### 2.5 MecânicoOS (multi-agente)

- **Fase atual:** _design + dados_. Implementação incremental,
  começando pelo Agente de Agenda/Conflitos (menor risco, regras claras).
- **Comunicação com o OficinaPRO:** exclusivamente via banco de dados +
  Realtime. Ações dos agentes viram linhas em `aprovacoes_pendentes`,
  exibidas como notificações no OficinaPRO.
- **Human-in-the-loop:** ações com impacto financeiro/contratual
  exigem aprovação do Admin antes de serem executadas. A configuração
  de "auto vs. sugestão" por agente fica em `agentes_configuracao`.
- **Modelo de IA:** Claude Haiku para tarefas frequentes e de baixa
  complexidade; Sonnet para decisões raras e complexas. Limite mensal
  configurável em `ANTHROPIC_BUDGET_USD`.

---

## 3. Fluxos críticos (resumo)

### 3.1 Criar uma OS

```
Usuário ─POST /os─► BFF ─INSERT ordem_servico─► Postgres
                       │
                       └─INSERT os_item (N)──► Postgres
                       │
                       └─INSERT os_timeline (created)──► Postgres
                       │
                       └─(MecânicoOS) agente agenda lê & reserva peças──► Postgres
```

### 3.2 Concluir uma OS (dispara baixa de estoque)

```
Usuário ─PATCH /os/:id {status: 'concluida'}─► BFF
                                                │
                                                ├─Valida transição via OS_TRANSITIONS
                                                ├─UPDATE ordem_servico SET status='concluida'
                                                ├─INSERT os_timeline (completed)
                                                └─(trigger Postgres) baixa estoque atômica
```

### 3.3 Aprovação legal de orçamento (IP + timestamp + código)

```
Cliente acessa link único do orçamento ─► BFF gera código 6 dígitos
                                          └─Envia código por SMS/WhatsApp (Evolution API)
Cliente digita código ─► BFF registra {ip, ts, code} em orcamentos.approval
                          └─UPDATE orcamentos SET status='aprovado'
```

### 3.4 Ação do MecânicoOS pedindo aprovação

```
Agente decide ação ─► INSERT mecanicoos_aprovacoes_pendentes
                       │
                       └─Realtime notifica front (apps/web)
                          └─Admin vê na inbox e aprova/rejeita/edita
                             └─PATCH /aprovacoes/:id (BFF)
                                └─Agente recebe status e continua pipeline
```

---

## 4. Decisões de arquitetura registradas

| # | Decisão | Por quê | Consequência |
|---|---------|---------|--------------|
| 1 | npm workspaces (não pnpm/yarn) | Padrão do Node, zero setup extra. | Todos devem ter npm ≥ 10. |
| 2 | Fastify (não Express/NestJS) | Performance, schema-first, TS nativo. | Curva leve; `@fastify/*` oficial. |
| 3 | Zod como única definição de tipo | Uma fonte para validação runtime + tipos estáticos. | Schemas podem ficar verbosos; é proposital. |
| 4 | Supabase para DB + Auth + Storage | Multi-tenant com RLS, evita reinventar auth. | Lock-in baixo (Postgres padrão). |
| 5 | Multi-agente orquestrado (não monólito) | Cada agente tem responsabilidade clara e testável. | Custo de orquestração (DB/fila). |
| 6 | MecânicoOS lê/escreve no DB (não em API) | Latência, simplicidade, fonte única. | RLS precisa isolar oficinas. |
| 7 | Aprovação legal via IP+timestamp+SMS | Sem custo com Clicksign/DocuSign. | Códigos precisam ter TTL + rate limit. |

---

## 5. O que **não** está definido ainda (TODO)

- Detalhes da fila de eventos (Redis vs. Postgres `LISTEN/NOTIFY`).
- Política de cache (CDN, Service Worker PWA).
- Estratégia de backup/restore do Postgres em produção.
- Observabilidade (Sentry, OpenTelemetry, métricas).
- Estratégia de feature flags.

Estes pontos serão preenchidos pelos tracks `be-supabase-bff` e
`mecanicoos-core` em iterações futuras.
