-- =============================================================================
-- Migration 0004: orcamentos, orcamento_itens, financeiro_lancamentos
-- =============================================================================
-- Orçamentos com versionamento e aprovação legal (IP + timestamp + código).
-- Lançamentos financeiros (entrada/saída) com vínculo opcional à OS.
-- =============================================================================

-- ============================================================================
-- Tabela: orcamentos
-- ============================================================================
create table public.orcamentos (
  id                   uuid primary key default gen_random_uuid(),
  oficina_id           uuid not null references public.oficinas(id) on delete cascade,
  os_id                uuid not null references public.ordens_servico(id) on delete cascade,
  versao               integer not null default 1,
  status               orcamento_status not null default 'rascunho',
  ip_aprovacao         inet,
  timestamp_aprovacao  timestamptz,
  codigo_validacao     text,
  codigo_expira_em     timestamptz,
  created_by           uuid references public.profiles(id) on delete set null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  -- Impede duas OSs distintas compartilharem a mesma (os_id, versao)
  constraint orcamentos_os_versao_uniq unique (os_id, versao),
  -- Se status = aprovado, exige timestamp + ip
  constraint orcamentos_aprovado_consistencia check (
    (status <> 'aprovado') or (timestamp_aprovacao is not null and ip_aprovacao is not null)
  ),
  -- Código de validação só faz sentido se orçamento já foi enviado
  constraint orcamentos_codigo_consistencia check (
    (codigo_validacao is null) or (status in ('enviado', 'aprovado'))
  )
);

create index idx_orcamentos_oficina on public.orcamentos (oficina_id);
create index idx_orcamentos_os      on public.orcamentos (os_id);
create index idx_orcamentos_status  on public.orcamentos (status);
create index idx_orcamentos_codigo  on public.orcamentos (codigo_validacao)
  where codigo_validacao is not null;

create trigger trg_orcamentos_updated_at
before update on public.orcamentos
for each row execute function public.tg_set_updated_at();

-- ============================================================================
-- Tabela: orcamento_itens
-- ============================================================================
create table public.orcamento_itens (
  id              uuid primary key default gen_random_uuid(),
  orcamento_id    uuid not null references public.orcamentos(id) on delete cascade,
  descricao       text not null,
  quantidade      numeric(12,2) not null default 1,
  valor_unitario  numeric(12,2) not null default 0,
  valor_total     numeric(12,2) generated always as (round(quantidade * valor_unitario, 2)) stored,
  constraint orc_itens_qtd_pos check (quantidade > 0),
  constraint orc_itens_valor_nonneg check (valor_unitario >= 0)
);

create index idx_orc_itens_orcamento on public.orcamento_itens (orcamento_id);

-- ============================================================================
-- Tabela: financeiro_lancamentos
-- ============================================================================
create table public.financeiro_lancamentos (
  id          uuid primary key default gen_random_uuid(),
  oficina_id  uuid not null references public.oficinas(id) on delete cascade,
  tipo        lancamento_tipo not null,
  categoria   text not null,
  descricao   text,
  valor       numeric(12,2) not null,
  data        date not null default current_date,
  os_id       uuid references public.ordens_servico(id) on delete set null,
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  constraint fin_valor_pos check (valor > 0)
);

create index idx_fin_oficina on public.financeiro_lancamentos (oficina_id, data desc);
create index idx_fin_tipo    on public.financeiro_lancamentos (oficina_id, tipo);
create index idx_fin_os      on public.financeiro_lancamentos (os_id) where os_id is not null;

-- ============================================================================
-- RLS
-- ============================================================================
alter table public.orcamentos            enable row level security;
alter table public.orcamento_itens       enable row level security;
alter table public.financeiro_lancamentos enable row level security;

-- ---- orcamentos ----
-- Operacional NÃO vê (regra 6.5.10/6.5.4) — apenas admin.
create policy "orcamentos_admin_select" on public.orcamentos
  for select to authenticated
  using (public.is_admin() and oficina_id = public.get_my_oficina_id());

create policy "orcamentos_admin_insert" on public.orcamentos
  for insert to authenticated
  with check (public.is_admin() and oficina_id = public.get_my_oficina_id());

create policy "orcamentos_admin_update" on public.orcamentos
  for update to authenticated
  using (public.is_admin() and oficina_id = public.get_my_oficina_id())
  with check (public.is_admin() and oficina_id = public.get_my_oficina_id());

create policy "orcamentos_admin_delete" on public.orcamentos
  for delete to authenticated
  using (public.is_admin() and oficina_id = public.get_my_oficina_id());

-- ---- orcamento_itens ----
-- Segue a visibilidade do orçamento (somente admin)
create policy "orcamento_itens_admin_select" on public.orcamento_itens
  for select to authenticated
  using (
    public.is_admin() and exists (
      select 1 from public.orcamentos o
      where o.id = orcamento_itens.orcamento_id
        and o.oficina_id = public.get_my_oficina_id()
    )
  );

create policy "orcamento_itens_admin_insert" on public.orcamento_itens
  for insert to authenticated
  with check (
    public.is_admin() and exists (
      select 1 from public.orcamentos o
      where o.id = orcamento_itens.orcamento_id
        and o.oficina_id = public.get_my_oficina_id()
    )
  );

create policy "orcamento_itens_admin_update" on public.orcamento_itens
  for update to authenticated
  using (
    public.is_admin() and exists (
      select 1 from public.orcamentos o
      where o.id = orcamento_itens.orcamento_id
        and o.oficina_id = public.get_my_oficina_id()
    )
  )
  with check (
    public.is_admin() and exists (
      select 1 from public.orcamentos o
      where o.id = orcamento_itens.orcamento_id
        and o.oficina_id = public.get_my_oficina_id()
    )
  );

create policy "orcamento_itens_admin_delete" on public.orcamento_itens
  for delete to authenticated
  using (
    public.is_admin() and exists (
      select 1 from public.orcamentos o
      where o.id = orcamento_itens.orcamento_id
        and o.oficina_id = public.get_my_oficina_id()
    )
  );

-- ---- financeiro_lancamentos ----
-- Operacional NÃO vê (regra 6.5.10)
create policy "fin_admin_select" on public.financeiro_lancamentos
  for select to authenticated
  using (public.is_admin() and oficina_id = public.get_my_oficina_id());

create policy "fin_admin_insert" on public.financeiro_lancamentos
  for insert to authenticated
  with check (public.is_admin() and oficina_id = public.get_my_oficina_id());

create policy "fin_admin_update" on public.financeiro_lancamentos
  for update to authenticated
  using (public.is_admin() and oficina_id = public.get_my_oficina_id())
  with check (public.is_admin() and oficina_id = public.get_my_oficina_id());

create policy "fin_admin_delete" on public.financeiro_lancamentos
  for delete to authenticated
  using (public.is_admin() and oficina_id = public.get_my_oficina_id());

-- =============================================================================
-- Fim da migration 0004
-- =============================================================================
