-- =============================================================================
-- Migration 0002: clientes, veiculos, veiculo_historico_proprietarios
-- =============================================================================
-- Clientes e veículos, com rastreabilidade de propriedade do veículo
-- (regra de negócio 6.5.4 / 6.8 — histórico do veículo é independente do dono).
-- =============================================================================

-- ============================================================================
-- Tabela: clientes
-- ============================================================================
create table public.clientes (
  id                      uuid primary key default gen_random_uuid(),
  oficina_id              uuid not null references public.oficinas(id) on delete cascade,
  nome                    text not null,
  cpf_cnpj                text,
  telefone                text,
  whatsapp                text,
  email                   citext,
  endereco                text,
  lgpd_consentimento      boolean not null default false,
  lgpd_consentimento_data timestamptz,
  observacoes             text,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  -- Pelo menos um identificador mínimo
  constraint clientes_min_doc check (cpf_cnpj is not null or telefone is not null or email is not null)
);

create index idx_clientes_oficina on public.clientes (oficina_id);
create index idx_clientes_nome    on public.clientes using gin (to_tsvector('portuguese', nome));
create index idx_clientes_cpf_cnpj on public.clientes (cpf_cnpj) where cpf_cnpj is not null;

create trigger trg_clientes_updated_at
before update on public.clientes
for each row execute function public.tg_set_updated_at();

-- ============================================================================
-- Tabela: veiculos
-- ============================================================================
create table public.veiculos (
  id                uuid primary key default gen_random_uuid(),
  cliente_id_atual  uuid not null references public.clientes(id) on delete restrict,
  oficina_id        uuid not null references public.oficinas(id) on delete cascade,
  placa             text not null,
  marca             text,
  modelo            text,
  ano               integer,
  cor               text,
  chassi            text,
  observacoes       text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  -- Placa é única por oficina (pode haver colisão entre oficinas distintas)
  constraint veiculos_placa_oficina_uniq unique (oficina_id, placa)
);

create index idx_veiculos_oficina on public.veiculos (oficina_id);
create index idx_veiculos_cliente  on public.veiculos (cliente_id_atual);
create index idx_veiculos_placa    on public.veiculos (placa);

create trigger trg_veiculos_updated_at
before update on public.veiculos
for each row execute function public.tg_set_updated_at();

-- ============================================================================
-- Tabela: veiculo_historico_proprietarios
-- ============================================================================
-- Permite manter o histórico do veículo mesmo após a venda/transferência.
-- Regra 6.5.4 / 6.8 do spec: histórico do veículo é independente do dono atual.
create table public.veiculo_historico_proprietarios (
  id          uuid primary key default gen_random_uuid(),
  veiculo_id  uuid not null references public.veiculos(id) on delete cascade,
  cliente_id  uuid not null references public.clientes(id) on delete restrict,
  data_inicio timestamptz not null default now(),
  data_fim    timestamptz,
  observacoes text
);

create index idx_veiculo_hist_veiculo on public.veiculo_historico_proprietarios (veiculo_id);
create index idx_veiculo_hist_cliente on public.veiculo_historico_proprietarios (cliente_id);
create index idx_veiculo_hist_periodo on public.veiculo_historico_proprietarios (veiculo_id, data_inicio desc);

-- Garante que, no máximo, um registro esteja "aberto" (data_fim null) por veículo
create unique index uq_veiculo_hist_aberto
  on public.veiculo_historico_proprietarios (veiculo_id)
  where data_fim is null;

-- ============================================================================
-- Função: ao inserir/atualizar veiculo, mantém o histórico sincronizado
-- ============================================================================
create or replace function public.tg_sync_veiculo_historico()
returns trigger
language plpgsql
as $$
begin
  -- INSERT: cria registro inicial
  if (tg_op = 'INSERT') then
    insert into public.veiculo_historico_proprietarios (veiculo_id, cliente_id, data_inicio)
    values (new.id, new.cliente_id_atual, now());
    return new;
  end if;

  -- UPDATE: se cliente_id_atual mudou, fecha o anterior e abre novo
  if (tg_op = 'UPDATE' and new.cliente_id_atual is distinct from old.cliente_id_atual) then
    update public.veiculo_historico_proprietarios
       set data_fim = now()
     where veiculo_id = old.id
       and data_fim is null;

    insert into public.veiculo_historico_proprietarios (veiculo_id, cliente_id, data_inicio)
    values (new.id, new.cliente_id_atual, now());
  end if;

  return new;
end;
$$;

create trigger trg_veiculos_historico
after insert or update on public.veiculos
for each row execute function public.tg_sync_veiculo_historico();

-- ============================================================================
-- RLS
-- ============================================================================
alter table public.clientes enable row level security;
alter table public.veiculos enable row level security;
alter table public.veiculo_historico_proprietarios enable row level security;

-- clientes: visíveis para qualquer usuário da oficina (admin e operacional)
create policy "clientes_select_oficina"
on public.clientes for select
to authenticated
using (oficina_id = public.get_my_oficina_id());

create policy "clientes_insert_oficina"
on public.clientes for insert
to authenticated
with check (oficina_id = public.get_my_oficina_id());

create policy "clientes_update_oficina"
on public.clientes for update
to authenticated
using (oficina_id = public.get_my_oficina_id())
with check (oficina_id = public.get_my_oficina_id());

create policy "clientes_delete_oficina"
on public.clientes for delete
to authenticated
using (oficina_id = public.get_my_oficina_id());

-- veiculos
create policy "veiculos_select_oficina"
on public.veiculos for select
to authenticated
using (oficina_id = public.get_my_oficina_id());

create policy "veiculos_insert_oficina"
on public.veiculos for insert
to authenticated
with check (oficina_id = public.get_my_oficina_id());

create policy "veiculos_update_oficina"
on public.veiculos for update
to authenticated
using (oficina_id = public.get_my_oficina_id())
with check (oficina_id = public.get_my_oficina_id());

create policy "veiculos_delete_oficina"
on public.veiculos for delete
to authenticated
using (oficina_id = public.get_my_oficina_id());

-- veiculo_historico_proprietarios: filtra via join com veiculos
create policy "veiculo_hist_select_via_veiculo"
on public.veiculo_historico_proprietarios for select
to authenticated
using (
  exists (
    select 1 from public.veiculos v
    where v.id = veiculo_historico_proprietarios.veiculo_id
      and v.oficina_id = public.get_my_oficina_id()
  )
);

create policy "veiculo_hist_insert_via_veiculo"
on public.veiculo_historico_proprietarios for insert
to authenticated
with check (
  exists (
    select 1 from public.veiculos v
    where v.id = veiculo_historico_proprietarios.veiculo_id
      and v.oficina_id = public.get_my_oficina_id()
  )
);

create policy "veiculo_hist_update_via_veiculo"
on public.veiculo_historico_proprietarios for update
to authenticated
using (
  exists (
    select 1 from public.veiculos v
    where v.id = veiculo_historico_proprietarios.veiculo_id
      and v.oficina_id = public.get_my_oficina_id()
  )
);

create policy "veiculo_hist_delete_via_veiculo"
on public.veiculo_historico_proprietarios for delete
to authenticated
using (
  exists (
    select 1 from public.veiculos v
    where v.id = veiculo_historico_proprietarios.veiculo_id
      and v.oficina_id = public.get_my_oficina_id()
  )
);

-- =============================================================================
-- Fim da migration 0002
-- =============================================================================
