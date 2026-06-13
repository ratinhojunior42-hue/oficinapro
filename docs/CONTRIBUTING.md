# Guia de Contribuição

> Bem-vindo! Este documento cobre tudo que você precisa para contribuir
> com o OficinaPRO + MecânicoOS: padrões de código, fluxo de PRs e dicas.

---

## 1. Princípios

1. **Regras de negócio primeiro.** Leia a especificação em
   `attachments/665a4b56__893af6b91fc7a4b5691a1dea2b932c78especificacao-ecossistema-oficinapro-mecanicoos.md`
   (especialmente a seção 6.6 — regras críticas). Quando em dúvida, pergunte.
2. **Single source of truth.** Tipos de domínio vivem em
   `packages/shared-types`. Front e BFF importam de lá; nada de redefinir.
3. **Validação no boundary.** Toda entrada externa (HTTP, Webhook, fila)
   passa por um schema Zod. Tipos TypeScript sem runtime não valem nada.
4. **Idioma do produto:** pt-BR. Mensagens de UI, comentários de regras
   de negócio e textos visíveis ao usuário em português. Mensagens de
   commit e código em inglês.
5. **LGPD desde o dia 1.** Não logue dados pessoais, não exponha
   service_role key ao front, respeite os flags de consentimento.

---

## 2. Setup local

```bash
# 1. Fork & clone
git clone https://github.com/sua-org/oficinapro.git
cd oficinapro

# 2. Variáveis de ambiente
cp .env.example .env
# edite o .env com suas chaves (veja docs/ENV_SETUP.md)

# 3. Deps + banco
npm install
docker compose up -d
npm run db:reset

# 4. Dev
npm run dev
```

Verifique a saúde:

- `curl http://localhost:3333/health` → `{"status":"ok",...}`
- `http://localhost:5173` → página do OficinaPRO
- `http://localhost:54321` → Supabase Studio

---

## 3. Padrões de código

### 3.1 TypeScript

- `strict: true` (já configurado em `tsconfig.base.json`).
- **Não use `any`.** Se precisar, use `unknown` e valide.
- Prefira `type` em vez de `interface` para uniões, _schemas_ inferidos de Zod.
- Use `readonly` em estruturas imutáveis; deixe mutação explícita.

### 3.2 Imports

- Use **caminhos relativos** dentro do mesmo workspace; `@/` é livre
  para alias quando o workspace tiver `tsconfig` próprio configurado.
- Schemas compartilhados: sempre `import { x } from '@oficinapro/shared-types'`.

### 3.3 Estilo

- Formatação automática com Prettier (`npm run format`).
- ESLint configurado em `.eslintrc.json` — `npm run lint` deve passar.
- **Comentários:** explique **por quê**, não **o quê**. O código mostra
  o quê.

### 3.4 Testes

- Vitest (já configurado em `packages/shared-types`).
- Estruture como `*.test.ts` ao lado do código em `__tests__/`.
- Cubra **regras de negócio** (transições de OS, validação de CPF, cálculo
  de totais) e **schemas Zod** (round-trip, edge cases).
- CI falha se `npm test` retornar código não-zero.

### 3.5 Nomes

- Variáveis: `camelCase`.
- Funções: verbos (`createOS`, `applyDiscount`).
- Tipos/classes: `PascalCase`.
- Constantes globais: `UPPER_SNAKE_CASE`.
- Tabelas SQL: `snake_case` (`ordem_servico`).

---

## 4. Commits (Conventional Commits)

Seguimos o padrão [Conventional Commits](https://www.conventionalcommits.org/).
O subject do commit deve permitir gerar changelogs automáticos.

Formato:

```
<type>(<scope>): <description>

<corpo opcional>

<footer opcional, ex.: "BREAKING CHANGE: ...">
```

| Type         | Quando usar                                  |
|--------------|----------------------------------------------|
| `feat`       | Nova funcionalidade.                         |
| `fix`        | Correção de bug.                             |
| `docs`       | Apenas documentação.                         |
| `style`      | Formatação, sem mudança de comportamento.    |
| `refactor`   | Mudança interna sem alterar comportamento.   |
| `perf`       | Melhoria de performance.                     |
| `test`       | Adiciona/ajusta testes.                      |
| `chore`      | Tarefas de manutenção (deps, CI, configs).   |
| `build`      | Mudanças em build/deps.                      |
| `ci`         | Mudanças em pipelines de CI.                 |

**Scope** é o workspace: `web`, `bff`, `shared-types`, `supabase`, `ci`, `docs`, `infra`.

Exemplos:

```bash
git commit -m "feat(bff): add POST /os endpoint with Zod validation"
git commit -m "fix(web): don't block OS creation when stock is low (rule 6.6.1)"
git commit -m "docs(env): add Evolution API setup instructions"
git commit -m "chore(deps): bump @supabase/supabase-js to 2.46.1"
```

Para mudanças que **quebram compatibilidade**, adicione `!` antes do
escopo e detalhe no corpo:

```bash
git commit -m "feat(bff)!: change /os payload shape

BREAKING CHANGE: ordemServicoSchema now requires `items` array."
```

---

## 5. Pull Requests

1. **Branch:** `feat/<escopo>-<descrição-curta>`, `fix/<escopo>-<descrição>`,
   `chore/<escopo>-<descrição>`. Use kebab-case.
2. **PR pequeno e focado.** Um PR = uma mudança lógica.
3. **Preencha o template** do PR (descrição, _screenshots_ se for UI,
   referência a issue/track, evidências de teste).
4. **CI verde** é requisito (lint + typecheck + test + build).
5. **1 aprovação** de mantenedor antes de mergear (2 se tocar em
   regras de negócio ou _auth_).
6. **Rebase** em cima de `main` antes do merge (evite merge commits).
7. **Squash & merge** para manter o `main` linear.

---

## 6. Pastas por track

Cada track tem um escopo claro para evitar pisar em pé alheio:

| Track              | Pastas que toca                                                                |
|--------------------|--------------------------------------------------------------------------------|
| `infra-setup`      | raiz do monorepo, `docker-compose.yml`, `.github/`, `docs/`, `packages/shared-types` (esqueleto), `supabase/migrations/0001_*`. |
| `fe-app`           | `apps/web/**`.                                                                 |
| `be-supabase-bff`  | `apps/bff/**` e `supabase/migrations/` (a partir de `0002_*`).                 |
| `mecanicoos-core`  | `apps/mecanicoos/**` (workspace novo) + `supabase/migrations/` para tabelas `mecanicoos_*`. |

Se precisar mexer em algo fora do seu escopo, abra um PR de ajuste com
label `cross-track` e chame atenção no canal de revisão.

---

## 7. Reportando bugs

Abra uma issue com:

- Descrição clara do problema.
- Passos para reproduzir.
- Comportamento esperado × observado.
- Versão (tag/commit) e ambiente (OS, Node, npm).
- Logs/screenshot, se aplicável.
- _Não inclua_ chaves de API, senhas ou dados pessoais.

Para **vulnerabilidades de segurança**, **não** abra issue pública.
Veja [`SECURITY.md`](./SECURITY.md).

---

## 8. Boas práticas extras

- **Não duplique regra de negócio** entre front e BFF. O front usa Zod
  para feedback rápido; o BFF é a fonte. A regra mora no schema.
- **Logs estruturados** (`pino` no BFF) — sem `console.log` solto.
- **Erros tipados** — use classes de erro customizadas e mapeie para
  status HTTP no BFF.
- **Migrações SQL sempre idempotentes** — use `IF NOT EXISTS`,
  `CREATE OR REPLACE`, etc.
- **Não exponha** `SUPABASE_SERVICE_ROLE_KEY` no front em hipótese alguma.

Obrigado por contribuir! 🚗🛠️
