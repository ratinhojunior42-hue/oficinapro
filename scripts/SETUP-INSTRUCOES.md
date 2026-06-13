# 🚀 Setup no Supabase Cloud — Passo a Passo

Como o sandbox onde eu rodo não tem acesso ao pooler do Supabase (DNS não
resolve `pooler.supabase.com` daqui), **você precisa aplicar as 6 migrations
manualmente no SQL Editor do Supabase**.

Tempo estimado: **3-5 minutos**.

---

## Passo 1: Acessar o SQL Editor

1. Abra https://app.supabase.com/project/ynukqijuivoqhkukdflj/sql/new
2. Você verá um editor SQL em branco

---

## Passo 2: Aplicar as 6 migrations EM ORDEM

Para cada arquivo abaixo, faça:

1. Abra o arquivo (caminho indicado)
2. **Copie TODO o conteúdo** (Ctrl+A → Ctrl+C)
3. Cole no SQL Editor do Supabase
4. Clique em **"Run"** (ou Ctrl+Enter)
5. Aguarde a confirmação "Success. No rows returned"
6. **Apague** o conteúdo do editor antes de colar a próxima

### Migrations (em ordem):

| # | Arquivo | Conteúdo |
|---|---------|----------|
| 1 | `supabase/migrations/0001_init_enums_profiles_oficinas.sql` | Enums, extensões, tabelas `oficinas` e `profiles` |
| 2 | `supabase/migrations/0002_clientes_veiculos.sql` | Tabelas `clientes`, `veiculos`, histórico de proprietários |
| 3 | `supabase/migrations/0003_pecas_ordens_servico.sql` | `pecas`, `ordens_servico`, `os_itens`, `os_timeline` |
| 4 | `supabase/migrations/0004_orcamentos_financeiro.sql` | `orcamentos`, `orcamento_itens`, `financeiro_lancamentos` |
| 5 | `supabase/migrations/0005_agendamentos_reservas_approval_log_settings_import.sql` | `agendamentos`, `reservas_estoque`, `approval_queue`, `agent_executions_log`, `automation_settings`, `import_history` |
| 6 | `supabase/migrations/0006_rls_helpers_and_test_seeds.sql` | Função `get_my_oficina_id()`, policies RLS |

### Como copiar o conteúdo:

**Linux/Mac:**
```bash
cat supabase/migrations/0001_init_enums_profiles_oficinas.sql | pbcopy   # Mac
cat supabase/migrations/0001_init_enums_profiles_oficinas.sql | xclip   # Linux
```

**Windows:** Abra no VSCode, Ctrl+A → Ctrl+C.

**Ou simplesmente:** Abra o arquivo no GitHub/GitLab/VSCode, copie, cole.

---

## Passo 3: Aplicar o Seed (dados de exemplo)

Depois das 6 migrations, faça o mesmo com o arquivo:

**`supabase/seed.sql`**

Ele cria:
- 1 oficina demo
- 2 usuários (admin + operacional) com senhas
- 5 clientes
- 10 veículos
- 20 peças
- 5 ordens de serviço em estados variados

---

## Passo 4: Verificar

1. Vá em **Table Editor** (menu lateral)
2. Você deve ver as tabelas: `oficinas`, `profiles`, `clientes`, `veiculos`, `pecas`, `ordens_servico`, `os_itens`, `os_timeline`, `orcamentos`, `orcamento_itens`, `financeiro_lancamentos`, `agendamentos`, `reservas_estoque`, `approval_queue`, `agent_executions_log`, `automation_settings`, `import_history`, `veiculo_historico_proprietarios`

3. Clique em `clientes` — deve ter 5 linhas
4. Clique em `pecas` — deve ter 20 linhas

Se sim, **está pronto!** ✅

---

## Passo 5: Me avisar

Quando terminar, me avise que eu:
- Valido o BFF conectando
- Faço o deploy (ou te guio pra rodar local)
- Te entrego login: `admin@oficinapro.demo` / `admin123`

---

## 🆘 Se der erro em alguma migration

O Supabase vai mostrar uma mensagem tipo:
- `permission denied` → ignore, o Supabase usa usuário postgres
- `relation already exists` → ignore, significa que migration anterior criou
- `type already exists` → ignore, mesma razão

Se der erro **diferente** desses, copia a mensagem e me manda.
