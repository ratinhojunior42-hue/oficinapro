-- =============================================================================
-- Migration 0005: agendamentos, reservas_estoque, approval_queue,
--                agent_executions_log, automation_settings, import_history
-- =============================================================================
-- Agendamentos, reservas atômicas de estoque, e filas/logs/configs do
-- MecânicoOS. Inclui a constraint UNIQUE parcial crítica para atomicidade.
-- =============================================================================

-- ============================================================================
-- Tabela: agendamentos
-- ============================================================================
create table public.agendamentos (
  id                uuid primary key default gen_random_uuid(),
  oficina_id        uuid not null references public.oficinas(id) on delete cascade,
  cliente_id        uuid not null references public.clientes(id) on delete restrict,
  veiculo_id        uuid references public.veiculos(id) on delete set null,
  mecanico_id       uuid references public.profiles(id) on delete set null,
  servico_descricao text not null,
  data_hora         timestamptz not null,
  duracao_minutos   integer not null default 60,
  status            agendamento_status not null default 'agendado',
  observacoes       text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint agend_duracao_pos check (duracao_minutos > 0)
);

create index idx_agend_oficina  on public.agendamentos (oficina_id);
create index idx_agend_data     on public.agendamentos (oficina_id, data_hora);
create index idx_agend_cliente  on public.agendamentos (cliente_id);
create index idx_agend_mecanico on public.agendamentos (mecanico_id) where mecanico_id is not null;
create index idx_agend_status   on public.agendamentos (status);

create trigger trg_agend_updated_at
before update on public.agendamentos
for each row execute function public.tg_set_updated_at();

-- ============================================================================
-- Tabela: reservas_estoque
-- ============================================================================
-- REGRA CRÍTICA 6.6.3: atomicidade all-or-nothing.
-- Apenas UMA reserva "ativa" (status='reservada') por (peca_id, os_id).
-- Garantido por UNIQUE INDEX parcial.
create table public.reservas_estoque (
  id          uuid primary key default gen_random_uuid(),
  peca_id     uuid not null references public.pecas(id) on delete cascade,
  os_id       uuid not null references public.ordens_servico(id) on delete cascade,
  quantidade  integer not null check (quantidade > 0),
  status      reserva_status not null default 'reservada',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Impede duas reservas ativas (reservada) para a mesma combinação peca+os
create unique index uq_reservas_pecas_os_ativa
  on public.reservas_estoque (peca_id, os_id)
  where status = 'reservada';

create index idx_reservas_peca   on public.reservas_estoque (peca_id);
create index idx_reservas_os     on public.reservas_estoque (os_id);
create index idx_reservas_status on public.reservas_estoque (status);

create trigger trg_reservas_updated_at
before update on public.reservas_estoque
for each row execute function public.tg_set_updated_at();

-- ============================================================================
-- Tabela: approval_queue (fila de aprovações do MecânicoOS)
-- ============================================================================
create table public.approval_queue (
  id            uuid primary key default gen_random_uuid(),
  oficina_id    uuid not null references public.oficinas(id) on delete cascade,
  agente        text not null,
  acao          text not null,
  payload       jsonb not null default '{}'::jsonb,
  status        approval_status not null default 'pendente',
  decidido_por  uuid references public.profiles(id) on delete set null,
  decidido_em   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index idx_approval_oficina on public.approval_queue (oficina_id, status, created_at desc);
create index idx_approval_agente  on public.approval_queue (agente);

create trigger trg_approval_updated_at
before update on public.approval_queue
for each row execute function public.tg_set_updated_at();

-- ============================================================================
-- Tabela: agent_executions_log (auditoria das execuções dos agentes)
-- ============================================================================
create table public.agent_executions_log (
  id          uuid primary key default gen_random_uuid(),
  oficina_id  uuid references public.oficinas(id) on delete cascade,
  agente      text not null,
  acao        text not null,
  dados       jsonb not null default '{}'::jsonb,
  resultado   text,
  created_at  timestamptz not null default now()
);

create index idx_agent_log_oficina on public.agent_executions_log (oficina_id, created_at desc);
create index idx_agent_log_agente  on public.agent_executions_log (agente, created_at desc);

-- ============================================================================
-- Tabela: automation_settings (configurações por agente)
-- ============================================================================
create table public.automation_settings (
  id          uuid primary key default gen_random_uuid(),
  oficina_id  uuid not null references public.oficinas(id) on delete cascade,
  agente      text not null,
  config      jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint automation_oficina_agente_uniq unique (oficina_id, agente)
);

create index idx_automation_oficina on public.automation_settings (oficina_id);

create trigger trg_automation_updated_at
before update on public.automation_settings
for each row execute function public.tg_set_updated_at();

-- ============================================================================
-- Tabela: import_history (histórico de importações de dados / caderno)
-- ============================================================================
create table public.import_history (
  id                uuid primary key default gen_random_uuid(),
  oficina_id        uuid not null references public.oficinas(id) on delete cascade,
  tipo              text not null,
  conteudo_original text,
  resultado         jsonb not null default '{}'::jsonb,
  created_by        uuid references public.profiles(id) on delete set null,
  created_at        timestamptz not null default now()
);

create index idx_import_oficina on public.import_history (oficina_id, created_at desc);

-- ============================================================================
-- RLS
-- ============================================================================
alter table public.agendamentos           enable row level security;
alter table public.reservas_estoque       enable row level security;
alter table public.approval_queue         enable row level security;
alter table public.agent_executions_log   enable row level security;
alter table public.automation_settings    enable row level security;
alter table public.import_history         enable row level security;

-- agendamentos: operacional e admin
create policy "agend_select_oficina" on public.agendamentos
  for select to authenticated using (oficina_id = public.get_my_oficina_id());

create policy "agend_insert_oficina" on public.agendamentos
  for insert to authenticated with check (oficina_id = public.get_my_oficina_id());

create policy "agend_update_oficina" on public.agendamentos
  for update to authenticated
  using (oficina_id = public.get_my_oficina_id())
  with check (oficina_id = public.get_my_oficina_id());

create policy "agend_delete_oficina" on public.agendamentos
  for delete to authenticated using (oficina_id = public.get_my_oficina_id());

-- reservas_estoque: filtrada via OS (oficina)
create policy "reservas_select_via_os" on public.reservas_estoque
  for select to authenticated using (
    exists (select 1 from public.ordens_servico o
            where o.id = reservas_estoque.os_id
              and o.oficina_id = public.get_my_oficina_id())
  );

create policy "reservas_insert_via_os" on public.reservas_estoque
  for insert to authenticated with check (
    exists (select 1 from public.ordens_servico o
            where o.id = reservas_estoque.os_id
              and o.oficina_id = public.get_my_oficina_id())
  );

create policy "reservas_update_via_os" on public.reservas_estoque
  for update to authenticated
  using (
    exists (select 1 from public.ordens_servico o
            where o.id = reservas_estoque.os_id
              and o.oficina_id = public.get_my_oficina_id())
  )
  with check (
    exists (select 1 from public.ordens_servico o
            where o.id = reservas_estoque.os_id
              and o.oficina_id = public.get_my_oficina_id())
  );

create policy "reservas_delete_via_os" on public.reservas_estoque
  for delete to authenticated using (
    exists (select 1 from public.ordens_servico o
            where o.id = reservas_estoque.os_id
              and o.oficina_id = public.get_my_oficina_id())
  );

-- approval_queue: somente admin (regra 6.5.10)
create policy "approval_admin_select" on public.approval_queue
  for select to authenticated
  using (public.is_admin() and oficina_id = public.get_my_oficina_id());

create policy "approval_admin_insert" on public.approval_queue
  for insert to authenticated
  with check (public.is_admin() and oficina_id = public.get_my_oficina_id());

create policy "approval_admin_update" on public.approval_queue
  for update to authenticated
  using (public.is_admin() and oficina_id = public.get_my_oficina_id())
  with check (public.is_admin() and oficina_id = public.get_my_oficina_id());

create policy "approval_admin_delete" on public.approval_queue
  for delete to authenticated
  using (public.is_admin() and oficina_id = public.get_my_oficina_id());

-- agent_executions_log: somente admin
create policy "agent_log_admin_select" on public.agent_executions_log
  for select to authenticated
  using (public.is_admin() and (oficina_id = public.get_my_oficina_id() or oficina_id is null));

create policy "agent_log_admin_insert" on public.agent_executions_log
  for insert to authenticated
  with check (public.is_admin() and (oficina_id = public.get_my_oficina_id() or oficina_id is null));

-- automation_settings: somente admin
create policy "automation_admin_select" on public.automation_settings
  for select to authenticated
  using (public.is_admin() and oficina_id = public.get_my_oficina_id());

create policy "automation_admin_insert" on public.automation_settings
  for insert to authenticated
  with check (public.is_admin() and oficina_id = public.get_my_oficina_id());

create policy "automation_admin_update" on public.automation_settings
  for update to authenticated
  using (public.is_admin() and oficina_id = public.get_my_oficina_id())
  with check (public.is_admin() and oficina_id = public.get_my_oficina_id());

create policy "automation_admin_delete" on public.automation_settings
  for delete to authenticated
  using (public.is_admin() and oficina_id = public.get_my_oficina_id());

-- import_history: somente admin
create policy "import_admin_select" on public.import_history
  for select to authenticated
  using (public.is_admin() and oficina_id = public.get_my_oficina_id());

create policy "import_admin_insert" on public.import_history
  for insert to authenticated
  with check (public.is_admin() and oficina_id = public.get_my_oficina_id());

create policy "import_admin_delete" on public.import_history
  for delete to authenticated
  using (public.is_admin() and oficina_id = public.get_my_oficina_id());

-- =============================================================================
-- Fim da migration 0005
-- =============================================================================
