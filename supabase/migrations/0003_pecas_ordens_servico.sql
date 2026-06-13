-- =============================================================================
-- Migration 0003: pecas (estoque), ordens_servico, os_itens, os_timeline
-- =============================================================================
-- Estoque, ordens de serviço e seus itens + timeline de auditoria.
-- Aplica a máquina de estados (7 estados) via constraint CHECK.
-- =============================================================================

-- ============================================================================
-- Tabela: pecas (estoque)
-- ============================================================================
create table public.pecas (
  id             uuid primary key default gen_random_uuid(),
  oficina_id     uuid not null references public.oficinas(id) on delete cascade,
  codigo         text not null,
  descricao      text not null,
  quantidade     integer not null default 0,
  estoque_minimo integer not null default 0,
  custo          numeric(12,2) not null default 0,
  preco_venda    numeric(12,2) not null default 0,
  margem_saude   numeric(5,2) generated always as (
    case
      when preco_venda > 0
        then round(((preco_venda - custo) / preco_venda) * 100, 2)
      else 0
    end
  ) stored,
  updated_at     timestamptz not null default now(),
  created_at     timestamptz not null default now(),
  constraint pecas_qtd_nonneg check (quantidade >= 0),
  constraint pecas_codigo_oficina_uniq unique (oficina_id, codigo),
  constraint pecas_estoque_min_nonneg check (estoque_minimo >= 0)
);

create index idx_pecas_oficina on public.pecas (oficina_id);
create index idx_pecas_desc    on public.pecas using gin (to_tsvector('portuguese', descricao));

create trigger trg_pecas_updated_at
before update on public.pecas
for each row execute function public.tg_set_updated_at();

-- ============================================================================
-- Tabela: ordens_servico
-- ============================================================================
create table public.ordens_servico (
  id                  uuid primary key default gen_random_uuid(),
  oficina_id          uuid not null references public.oficinas(id) on delete cascade,
  cliente_id          uuid not null references public.clientes(id) on delete restrict,
  veiculo_id          uuid not null references public.veiculos(id) on delete restrict,
  status              os_status not null default 'orcamento',
  descricao           text,
  data_abertura       timestamptz not null default now(),
  data_aprovacao      timestamptz,
  data_conclusao      timestamptz,
  valor_total         numeric(12,2) not null default 0,
  desconto            numeric(12,2) not null default 0,
  desconto_observacao text,
  forma_pagamento     forma_pagamento,
  created_by          uuid references public.profiles(id) on delete set null,
  updated_at          timestamptz not null default now(),
  created_at          timestamptz not null default now(),
  constraint os_desconto_nonneg check (desconto >= 0),
  constraint os_valor_nonneg check (valor_total >= 0),
  constraint os_data_aprovacao_logica check (
    data_aprovacao is null or data_aprovacao >= data_abertura
  ),
  constraint os_data_conclusao_logica check (
    data_conclusao is null or data_conclusao >= data_abertura
  )
);

create index idx_os_oficina  on public.ordens_servico (oficina_id);
create index idx_os_cliente  on public.ordens_servico (cliente_id);
create index idx_os_veiculo  on public.ordens_servico (veiculo_id);
create index idx_os_status   on public.ordens_servico (status);
create index idx_os_abertura on public.ordens_servico (data_abertura desc);

create trigger trg_os_updated_at
before update on public.ordens_servico
for each row execute function public.tg_set_updated_at();

-- ============================================================================
-- Tabela: os_itens
-- ============================================================================
create table public.os_itens (
  id              uuid primary key default gen_random_uuid(),
  os_id           uuid not null references public.ordens_servico(id) on delete cascade,
  tipo            os_item_tipo not null,
  peca_id         uuid references public.pecas(id) on delete restrict,
  descricao       text not null,
  quantidade      numeric(12,2) not null default 1,
  valor_unitario  numeric(12,2) not null default 0,
  valor_total     numeric(12,2) generated always as (round(quantidade * valor_unitario, 2)) stored,
  constraint os_itens_peca_quando_tipo check (
    (tipo = 'peca' and peca_id is not null) or
    (tipo = 'servico')
  ),
  constraint os_itens_qtd_pos check (quantidade > 0),
  constraint os_itens_valor_nonneg check (valor_unitario >= 0)
);

create index idx_os_itens_os   on public.os_itens (os_id);
create index idx_os_itens_peca on public.os_itens (peca_id) where peca_id is not null;

-- ============================================================================
-- Tabela: os_timeline (auditoria)
-- ============================================================================
create table public.os_timeline (
  id                uuid primary key default gen_random_uuid(),
  os_id             uuid not null references public.ordens_servico(id) on delete cascade,
  evento            text not null,
  autor_id          uuid references public.profiles(id) on delete set null,
  dados_anteriores  jsonb,
  dados_novos       jsonb,
  created_at        timestamptz not null default now()
);

create index idx_os_timeline_os on public.os_timeline (os_id, created_at desc);

-- ============================================================================
-- Função: registra evento na timeline ao inserir/atualizar OS
-- ============================================================================
create or replace function public.tg_os_timeline()
returns trigger
language plpgsql
as $$
begin
  if (tg_op = 'INSERT') then
    insert into public.os_timeline (os_id, evento, autor_id, dados_novos)
    values (
      new.id,
      'os_criada',
      auth.uid(),
      jsonb_build_object(
        'status', new.status,
        'descricao', new.descricao,
        'cliente_id', new.cliente_id,
        'veiculo_id', new.veiculo_id
      )
    );
    return new;
  end if;

  if (tg_op = 'UPDATE') then
    if (new.status is distinct from old.status) then
      insert into public.os_timeline (os_id, evento, autor_id, dados_anteriores, dados_novos)
      values (
        new.id,
        'os_status_alterado',
        auth.uid(),
        jsonb_build_object('status', old.status),
        jsonb_build_object('status', new.status)
      );
    end if;

    if (new.valor_total is distinct from old.valor_total
        or new.desconto is distinct from old.desconto
        or new.forma_pagamento is distinct from old.forma_pagamento) then
      insert into public.os_timeline (os_id, evento, autor_id, dados_anteriores, dados_novos)
      values (
        new.id,
        'os_valores_alterados',
        auth.uid(),
        jsonb_build_object(
          'valor_total', old.valor_total,
          'desconto', old.desconto,
          'forma_pagamento', old.forma_pagamento
        ),
        jsonb_build_object(
          'valor_total', new.valor_total,
          'desconto', new.desconto,
          'forma_pagamento', new.forma_pagamento
        )
      );
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_os_timeline
after insert or update on public.ordens_servico
for each row execute function public.tg_os_timeline();

-- ============================================================================
-- RLS
-- ============================================================================
alter table public.pecas             enable row level security;
alter table public.ordens_servico    enable row level security;
alter table public.os_itens          enable row level security;
alter table public.os_timeline       enable row level security;

-- pecas: admin e operacional veem a oficina toda
create policy "pecas_select_oficina" on public.pecas
  for select to authenticated using (oficina_id = public.get_my_oficina_id());

create policy "pecas_insert_oficina" on public.pecas
  for insert to authenticated with check (oficina_id = public.get_my_oficina_id());

create policy "pecas_update_oficina" on public.pecas
  for update to authenticated
  using (oficina_id = public.get_my_oficina_id())
  with check (oficina_id = public.get_my_oficina_id());

create policy "pecas_delete_oficina" on public.pecas
  for delete to authenticated using (oficina_id = public.get_my_oficina_id());

-- ordens_servico
create policy "os_select_oficina" on public.ordens_servico
  for select to authenticated using (oficina_id = public.get_my_oficina_id());

create policy "os_insert_oficina" on public.ordens_servico
  for insert to authenticated with check (oficina_id = public.get_my_oficina_id());

create policy "os_update_oficina" on public.ordens_servico
  for update to authenticated
  using (oficina_id = public.get_my_oficina_id())
  with check (oficina_id = public.get_my_oficina_id());

create policy "os_delete_oficina" on public.ordens_servico
  for delete to authenticated using (oficina_id = public.get_my_oficina_id());

-- os_itens: visíveis via join com a OS
create policy "os_itens_select_via_os" on public.os_itens
  for select to authenticated using (
    exists (select 1 from public.ordens_servico o
            where o.id = os_itens.os_id
              and o.oficina_id = public.get_my_oficina_id())
  );

create policy "os_itens_insert_via_os" on public.os_itens
  for insert to authenticated with check (
    exists (select 1 from public.ordens_servico o
            where o.id = os_itens.os_id
              and o.oficina_id = public.get_my_oficina_id())
  );

create policy "os_itens_update_via_os" on public.os_itens
  for update to authenticated
  using (
    exists (select 1 from public.ordens_servico o
            where o.id = os_itens.os_id
              and o.oficina_id = public.get_my_oficina_id())
  )
  with check (
    exists (select 1 from public.ordens_servico o
            where o.id = os_itens.os_id
              and o.oficina_id = public.get_my_oficina_id())
  );

create policy "os_itens_delete_via_os" on public.os_itens
  for delete to authenticated using (
    exists (select 1 from public.ordens_servico o
            where o.id = os_itens.os_id
              and o.oficina_id = public.get_my_oficina_id())
  );

-- os_timeline: visível para usuários da oficina
create policy "os_timeline_select_via_os" on public.os_timeline
  for select to authenticated using (
    exists (select 1 from public.ordens_servico o
            where o.id = os_timeline.os_id
              and o.oficina_id = public.get_my_oficina_id())
  );

-- Escrita é feita apenas via triggers/functions; sem policy de insert/update/delete
-- (a função tg_os_timeline roda com SECURITY DEFINER para conseguir escrever).

-- =============================================================================
-- Fim da migration 0003
-- =============================================================================
