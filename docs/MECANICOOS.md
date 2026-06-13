# MecânicoOS — Sistema Multi-Agente de IA

> **Status:** ✅ **v1.1 entregue** — 4 agentes funcionais (Conflitos, Cobrança, Orçamentos com IA, Estoque)

## 1. O que é o MecânicoOS

Sistema multi-agente que automatiza a operação administrativa de uma oficina
mecânica. Atua **em segundo plano**, preparando e sugerindo ações — sempre com
**aprovação humana** do proprietário (regra 7.2 da spec).

## 2. Princípio: Human-in-the-Loop

Toda ação com impacto financeiro, contratual ou de relacionamento passa por
uma **fila de aprovação** (`approval_queue`). O admin revisa, aprova, edita
ou rejeita pelo OficinaPRO (tela `/mecanico-os`).

## 3. Agentes implementados (v1)

### 3.1 Agente de Conflitos de Agenda

**Responsabilidade:** detectar overlap de agendamentos por mecânico, horários
no passado, e reservas de estoque indisponíveis.

**Endpoints BFF:**
- `POST /agents/conflitos/scan` — roda detecção completa + enfileira sugestões
- `POST /agents/conflitos/aplicar/:id` — aplica a ação aprovada

**Tipos de conflito detectados:**
- `overlap_mecanico` (severidade alta) — sugere reagendar 24h depois
- `horario_passado` (severidade média) — sugere notificar cliente
- `pecas_indisponiveis` (severidade média) — sugere comprar peças

**Arquivos:**
- `apps/bff/src/modules/agents/conflitos/service.ts`
- `apps/bff/src/modules/agents/conflitos/routes.ts`
- `apps/bff/tests/agents-conflitos.test.ts`

### 3.2 Agente de Cobrança

**Responsabilidade:** identificar OSs concluídas sem pagamento, orçamentos
aprovados parados, e classificar inadimplência.

**Endpoints BFF:**
- `POST /agents/cobranca/scan` — roda ciclo completo

**Regras de classificação:**
- 0-14 dias atraso → `enviar_lembrete` (severidade baixa)
- 15-30 dias → `enviar_lembrete` (severidade média)
- 31+ dias → `marcar_inadimplente` (severidade alta)
- Orçamentos parados há 3+ dias → `notificar_cliente`

**Arquivos:**
- `apps/bff/src/modules/agents/cobranca/service.ts`
- `apps/bff/src/modules/agents/cobranca/routes.ts`
- `apps/bff/tests/agents-cobranca.test.ts`

## 4. Interface no OficinaPRO

**Rota:** `/mecanico-os` (admin only)

**Componente:** `apps/web/src/pages/agents/AgentsApprovalPage.tsx`

**Features:**
- KPIs no topo (pendentes, alta severidade, cobranças, conflitos)
- Filtro "Pendentes" / "Todos"
- Cards por item com: agente, ação proposta, justificativa, severidade
- Botões "Aprovar" e "Rejeitar"
- Sidebar com link "MecanicoOS" (visível só para admin)

## 5. Como o usuário usa

1. Clica em "MecanicoOS" na sidebar
2. Vê a fila de sugestões geradas pelos agentes
3. Pode disparar scans manuais (botões "Conflitos", "Cobrança", "Estoque")
4. Lê a justificativa de cada uma
5. Aprova ou rejeita com 1 clique
6. Ação aprovada é executada automaticamente

## 6. Agentes implementados (v1.1)

### 6.1 Agente de Conflitos de Agenda ✅

Detecta overlap de mecânicos e horários passados, sugere reagendar.

### 6.2 Agente de Cobrança ✅

Identifica OSs sem pagamento, classifica por severidade, sugere lembretes
ou marcar como inadimplente.

### 6.3 Agente de Orçamentos (com IA) ✅

Recebe texto livre e gera orçamento estruturado usando **Claude Haiku**
(com fallback para Sonnet se necessário). Estratégia mock quando
`ANTHROPIC_API_KEY` não está configurada.

**Endpoint:** `POST /agents/orcamentos/gerar`
```json
{
  "texto": "Carro fazendo barulho no freio, pastilha pode estar gasta",
  "contexto": { "clienteNome": "João", "veiculo": { "marca": "Toyota", "modelo": "Corolla", "ano": 2018 } }
}
```

**Resposta:** JSON estruturado com diagnóstico, lista de itens (serviço/peça),
valores estimados, e confiança.

### 6.4 Agente de Estoque/Reposição ✅

Analisa consumo dos últimos 30 dias, detecta peças abaixo do mínimo ou com
ruptura iminente (<7 dias), sugere compra.

**Lógica:**
- Abaixo do mínimo → reposição
- Ruptura em <7 dias → reposição
- Quantidade sugerida = max(consumo_60_dias, 2x mínimo)

## 7. Próximos agentes (v2)

- **Agente de Comunicação (WhatsApp)** — envio via Evolution API (já integrado)
- **Agente de Cobrança/Financeiro** — parcelamento e renegociação
- **Agente de Orçamentos avançado** — contexto histórico do cliente/veículo

## 8. Stack de IA

- **Claude Haiku** para tarefas de baixa complexidade (classificação,
  lembretes, respostas simples) — usado pelo Agente de Orçamentos
- **Claude Sonnet** para decisões complexas (orçamentos detalhados,
  análise de conflitos com múltiplas variáveis) — fallback do Haiku

Custo otimizado pelo tier do modelo.

## 9. Integração com WhatsApp (Evolution API)

Cliente já implementado em `apps/bff/src/integrations/evolution.ts`.
Funciona em modo **log-only** quando `EVOLUTION_*` não está configurado
(útil pra dev/test).

Quando ativado:
- Agente de Cobrança envia lembretes via WhatsApp
- Agente de Comunicação confirma agendamentos
- Agente de Orçamentos envia orçamentos em PDF
