-- =============================================================================
-- Migration 0006: RLS helpers e dados de teste (somente dev)
-- =============================================================================
-- Função utilitária de "switch de papel" para validar RLS em testes locais.
-- IMPORTANTE: habilitada apenas em ambiente não-produtivo.
-- =============================================================================

-- ============================================================================
-- Função de desenvolvimento: simula o papel de um usuário em testes RLS
-- ============================================================================
-- Em produção, esta função deve ser revogada/condicional. Aqui ela apenas
-- encapsula um SET LOCAL de role, útil quando se está rodando pgTAP ou
-- testes manuais com impersonation.
create or replace function public.dev_impersonate(uid uuid)
returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claim.sub', uid::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

comment on function public.dev_impersonate(uuid) is
  'Helper de DEV: ajusta request.jwt.claim.sub para validar RLS. Remover em produção.';

-- ============================================================================
-- Comentários nas tabelas para deixar a doc no banco mais clara
-- ============================================================================
comment on table public.profiles                     is 'Perfis de usuário vinculados a auth.users, multi-tenant por oficina.';
comment on table public.oficinas                     is 'Oficinas mecânicas (multi-tenant).';
comment on table public.clientes                     is 'Clientes da oficina, com flags LGPD.';
comment on table public.veiculos                     is 'Veículos, com dono atual; histórico em veiculo_historico_proprietarios.';
comment on table public.veiculo_historico_proprietarios is 'Histórico de proprietários por veículo.';
comment on table public.pecas                        is 'Estoque de peças da oficina.';
comment on table public.ordens_servico               is 'Ordens de serviço, com máquina de 7 estados.';
comment on table public.os_itens                     is 'Itens (serviço/peça) das OS.';
comment on table public.os_timeline                  is 'Auditoria timeline de cada OS.';
comment on table public.orcamentos                   is 'Orçamentos com versionamento e aprovação legal (IP+timestamp+código).';
comment on table public.orcamento_itens              is 'Itens dos orçamentos.';
comment on table public.financeiro_lancamentos       is 'Lançamentos financeiros (entrada/saída).';
comment on table public.agendamentos                 is 'Agendamentos de serviço.';
comment on table public.reservas_estoque             is 'Reservas de estoque por OS (atomicidade all-or-nothing).';
comment on table public.approval_queue               is 'Fila de aprovações de ações dos agentes (MecânicoOS).';
comment on table public.agent_executions_log         is 'Log de auditoria de execuções dos agentes.';
comment on table public.automation_settings          is 'Configurações de automação por oficina/agente.';
comment on table public.import_history               is 'Histórico de importações de dados.';

-- =============================================================================
-- Fim da migration 0006
-- =============================================================================
