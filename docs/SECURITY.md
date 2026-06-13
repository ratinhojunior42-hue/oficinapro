# Segurança — OficinaPRO

> Este documento cobre as práticas de segurança, LGPD e resposta a
> incidentes do OficinaPRO + MecânicoOS. **Leia antes** de qualquer PR
> que toque em autenticação, RLS, dados pessoais ou integrações externas.

---

## 1. Princípios

1. **Defense in depth.** Segurança em camadas: rede (HTTPS), aplicação
   (auth + validação), banco (RLS), dados (criptografia).
2. **Privilégio mínimo.** Cada componente só tem as permissões que
   precisa. O front **nunca** vê `service_role` key.
3. **Validação no boundary.** Toda entrada externa (HTTP, Webhook, fila)
   passa por schema Zod. _Trust no one._
4. **Auditoria.** Ações sensíveis (mudança de status de OS, aprovação
   de orçamento, baixa de estoque) ficam na `os_timeline` /
   `orcamento.approval` / `agentes_log_execucao`.
5. **Segredos em lugar seguro.** Nada de API key no código ou em
   arquivos commitáveis. Use Vercel/Railway Secrets + `.env` (que
   está no `.gitignore`).

---

## 2. Variáveis sensíveis e onde elas vivem

| Variável                       | Onde fica (dev)    | Onde fica (prod)               | Quem pode ver     |
|--------------------------------|--------------------|--------------------------------|-------------------|
| `SUPABASE_SERVICE_ROLE_KEY`    | `.env` (local)     | Railway Secrets                | **Apenas BFF**    |
| `SUPABASE_ANON_KEY`            | `.env`             | Vercel Env + Railway           | Front + BFF       |
| `ANTHROPIC_API_KEY`            | `.env`             | Railway Secrets                | **Apenas BFF**    |
| `EVOLUTION_API_KEY`            | `.env`             | Railway Secrets                | **Apenas BFF**    |
| `FIPE_API_KEY`                 | `.env`             | Railway Secrets                | **Apenas BFF**    |
| `SENTRY_DSN_*`                 | `.env`             | Vercel/Railway Env             | Front/BFF (público, é DSN) |

> ⚠️ **Regra de ouro:** se uma variável que deveria ser "só do servidor"
> acabar exposta no bundle do front, **revogue e troque a chave
> imediatamente**. Não é paranoia: vazamento de `service_role` =
> leitura/escrita irrestrita no banco.

---

## 3. Autenticação e autorização

### 3.1 Auth via Supabase

- O usuário final loga pelo Supabase Auth (e-mail/senha + magic link
  no MVP).
- O BFF valida o JWT em cada request via `@supabase/supabase-js`
  (server client) e extrai o `user.id` + `user.app_metadata.oficina_id`.
- O front usa o client JS do Supabase para _sign in_ e para queries
  cobertas por RLS.

### 3.2 Papéis (RBAC)

Dois papéis, definidos em `packages/shared-types`:

| Papel          | Pode                                                       |
|----------------|------------------------------------------------------------|
| `admin`        | Tudo (incluindo financeiro, configurações, gestão de usuários). |
| `operacional`  | OS, agenda, clientes, veículos, estoque. **Sem** acesso a dados financeiros sensíveis. |

A autorização por papel é aplicada em **duas camadas**:

1. **Back-end (BFF):** cada rota verifica `role` do usuário antes de
   responder.
2. **Banco (RLS):** policies por papel limitam o que cada `auth.uid()`
   pode ver/escrever.

### 3.3 Tokens

- JWT do Supabase, expira em ~1 h.
- Refresh token rotativo, armazenado em cookie `httpOnly` (no front).
- **Nunca** armazene tokens em `localStorage` (vulnerável a XSS).

---

## 4. Row Level Security (RLS)

**Obrigatório** em todas as tabelas de negócio. Padrão:

```sql
ALTER TABLE public.cliente ENABLE ROW LEVEL SECURITY;

CREATE POLICY "oficina_isolation" ON public.cliente
  USING (oficina_id = (auth.jwt() -> 'app_metadata' ->> 'oficina_id')::uuid);
```

Para refinar (admin vê tudo, operacional não vê financeiro):

```sql
CREATE POLICY "operacional_no_financeiro" ON public.financeiro_lancamento
  FOR SELECT
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );
```

A migração para ligar RLS em todas as tabelas é responsabilidade do
track `be-supabase-bff` — a migration **deveria** ser uma das
primeiras entregues.

---

## 5. LGPD

### 5.1 Base legal

- **Execução de contrato** (serviço contratado pelo cliente da oficina).
- **Legítimo interesse** (cobrança, retenção de histórico do veículo
  mesmo após transferência de propriedade — justificar e documentar).
- **Consentimento** para marketing e comunicações opcionais.

### 5.2 Direitos do titular

Implementar endpoints no BFF para:

| Direito                | Endpoint                       | Prazo (LGPD) |
|------------------------|--------------------------------|--------------|
| Confirmação de acesso  | `GET /lgpd/meus-dados`         | Imediato     |
| Acesso (cópia)         | `GET /lgpd/meus-dados/export`  | 15 dias      |
| Correção               | `PATCH /lgpd/meus-dados`       | Imediato     |
| Anonimização           | `POST /lgpd/anonimizar`        | 15 dias      |
| Eliminação             | `POST /lgpd/eliminar`          | 15 dias      |
| Portabilidade          | `GET /lgpd/meus-dados/export`  | 15 dias      |
| Revogação de consentimento | `DELETE /lgpd/consentimento/{tipo}` | Imediato |

### 5.3 Flags de consentimento

- Por cliente: `lgpdConsent = { marketing, dataSharing, consentedAt }`
  (definido em `packages/shared-types`).
- Registradas **com timestamp e quem coletou** (audit trail).
- Revogação parcial permitida (opt-out de marketing sem perder o
  serviço principal).

### 5.4 Retenção

- Dados pessoais: mantidos enquanto houver relação contratual + 5 anos
  (prescrição legal para fins fiscais/cíveis).
- Logs de agente: 12 meses, depois anonimizados.
- Backups: política alinhada ao Supabase (PITR 7 dias no Pro).

---

## 6. Proteções de aplicação

### 6.1 CORS

- BFF aceita apenas a `BFF_CORS_ORIGIN` configurada (URL do front).
- Nada de `*` em produção.

### 6.2 Rate limiting

- BFF: limite por IP + por usuário autenticado (Fastify tem `@fastify/rate-limit`).
- Endpoints sensíveis (login, aprovação de orçamento) com limite
  mais agressivo.

### 6.3 Validação de input

- **Toda** entrada do front ou de webhook passa por schema Zod.
- Rejeitar **silenciosamente** inputs extras (`z.strict()`).
- Erros de validação retornam 400 com lista de campos — **sem**
  vazar stack trace em prod.

### 6.4 Upload de arquivos

- Validar MIME type e tamanho **antes** de aceitar.
- Scan básico de magic numbers.
- Storage privado + URLs assinadas (Supabase Storage).

### 6.5 Webhooks (Evolution API, etc.)

- Verificar assinatura quando o provedor oferecer.
- Em caso de webhook "seco", usar **código de uso único** (parâmetro
  `?nonce=...` que o BFF gera e confere).

### 6.6 Logs

- Sem `console.log` de payloads em produção.
- Logger estruturado (`pino` no BFF) com `redaction` para campos
  sensíveis (`password`, `token`, `cpf`, `email`, `phone`).
- Sentry com `beforeSend` para filtrar PII antes de enviar.

---

## 7. Resposta a incidentes

### 7.1 Reporte

Achou uma vulnerabilidade? **Não abra issue pública.** Envie um e-mail
para `security@oficinapro.app` (ou canal configurado pela operação)
com:

- Descrição técnica da falha.
- Passos para reproduzir.
- Impacto estimado.
- (Opcional) sugestão de correção.

### 7.2 SLAs internos

| Severidade | Tempo de resposta inicial | Tempo de fix    |
|------------|---------------------------|------------------|
| Crítica    | 24 h                      | 72 h             |
| Alta       | 72 h                      | 7 dias           |
| Média      | 7 dias                    | 30 dias          |
| Baixa      | 30 dias                   | próximo release  |

### 7.3 Pós-incidente

- Escrever _postmortem_ sem culpados.
- Adicionar teste de regressão.
- Adicionar detecção no Sentry / logs.

---

## 8. Checklist de PR seguro

Antes de pedir review em PR que toca em auth, dados ou integrações:

- [ ] Validei toda entrada com Zod (`z.strict()` quando aplicável).
- [ ] Não loguei PII em `console.*` nem em `pino` sem `redact`.
- [ ] Verifiquei que a role do usuário confere com o que a rota exige.
- [ ] Não introduzi SQL dinâmico concatenado (use _parameterized queries_).
- [ ] Não comitei `.env`, chaves, senhas ou tokens.
- [ ] Para webhooks, validei assinatura/nonce.
- [ ] Para uploads, validei MIME e tamanho.
- [ ] Adicionei/ajustei teste de segurança quando fazia sentido.
- [ ] Marquei a issue como `security-review` se for mudança crítica.

---

## 9. Roadmap de segurança

A fazer em iterações futuras:

- [ ] 2FA (TOTP) para `admin`.
- [ ] Audit log imutável (WORM storage).
- [ ] DLP automatizado no CI (ex.: `gitleaks`).
- [ ] Pentest externo antes do GA.
- [ ] Bug bounty program (após GA).
- [ ] DPA (Data Processing Agreement) com fornecedores (Anthropic, Evolution, Supabase).

---

> Segurança é cultura, não checklist. Dúvidas? Chame no canal
> `#segurança` interno.
