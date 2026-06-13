-- =============================================================================
-- Migration 0001: Initialization — extensions, enums, profiles, oficinas
-- =============================================================================
-- Descrição: setup base, extensões, tipos enumerados, tabelas fundamentais
--            (oficinas e profiles) com helper de RLS.
-- =============================================================================

-- Extensões necessárias ---------------------------------------------------
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";
create extension if not exists "citext";

-- Enums --------------------------------------------------------------------
-- Perfis de usuário dentro do OficinaPRO
do $$ begin
  create type user_role as enum ('admin', 'operacional');
exception when duplicate_object then null; end $$;

-- Estados da Ordem de Serviço (7 estados conforme spec seção 6.7)
do $$ begin
  create type os_status as enum (
    'orcamento',
    'aprovada',
    'em_andamento',
    'aguardando_pecas',
    'aguardando_retirada',
    'concluida',
    'cancelada'
  );
exception when duplicate_object then null; end $$;

-- Tipo de item em OS
do $$ begin
  create type os_item_tipo as enum ('servico', 'peca');
exception when duplicate_object then null; end $$;

-- Forma de pagamento
do $$ begin
  create type forma_pagamento as enum ('dinheiro', 'pix', 'cartao', 'outro');
exception when duplicate_object then null; end $$;

-- Status de orçamento
do $$ begin
  create type orcamento_status as enum (
    'rascunho',
    'enviado',
    'aprovado',
    'rejeitado',
    'expirado'
  );
exception when duplicate_object then null; end $$;

-- Tipo de lançamento financeiro
do $$ begin
  create type lancamento_tipo as enum ('entrada', 'saida');
exception when duplicate_object then null; end $$;

-- Status de agendamento
do $$ begin
  create type agendamento_status as enum (
    'agendado',
    'confirmado',
    'em_andamento',
    'concluido',
    'cancelado'
  );
exception when duplicate_object then null; end $$;

-- Status de reserva de estoque
do $$ begin
  create type reserva_status as enum ('reservada', 'confirmada', 'liberada');
exception when duplicate_object then null; end $$;

-- Status da fila de aprovações (MecânicoOS)
do $$ begin
  create type approval_status as enum (
    'pendente',
    'aprovado',
    'rejeitado',
    'expirado'
  );
exception when duplicate_object then null; end $$;

-- ============================================================================
-- Tabela: oficinas
-- ============================================================================
create table public.oficinas (
  id           uuid primary key default gen_random_uuid(),
  nome         text not null,
  cnpj         text,
  endereco     text,
  telefone     text,
  config_geral jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index idx_oficinas_cnpj on public.oficinas (cnpj) where cnpj is not null;

-- ============================================================================
-- Tabela: profiles
-- ============================================================================
-- Vinculada a auth.users do Supabase (auth.users(id) -> profiles(id))
-- Cada usuário pertence a uma única oficina (multi-tenant)
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  oficina_id  uuid not null references public.oficinas(id) on delete restrict,
  full_name   text not null,
  role        user_role not null default 'operacional',
  phone       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index idx_profiles_oficina on public.profiles (oficina_id);
create index idx_profiles_role    on public.profiles (role);

-- ============================================================================
-- Função utilitária: retorna a oficina_id do usuário logado
-- ============================================================================
-- Usada pelas políticas RLS para filtragem multi-tenant.
-- SECURITY DEFINER para que possa ser usada por usuários autenticados.
create or replace function public.get_my_oficina_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select oficina_id
  from public.profiles
  where id = auth.uid()
  limit 1;
$$;

-- ============================================================================
-- Função utilitária: retorna o role do usuário logado
-- ============================================================================
create or replace function public.get_my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role::text
  from public.profiles
  where id = auth.uid()
  limit 1;
$$;

-- ============================================================================
-- Função utilitária: checa se o usuário logado é admin
-- ============================================================================
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select role = 'admin' from public.profiles where id = auth.uid() limit 1),
    false
  );
$$;

-- ============================================================================
-- Trigger genérica de updated_at
-- ============================================================================
create or replace function public.tg_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Aplica o trigger de updated_at nas tabelas relevantes (criadas adiante
-- conforme as migrations forem aplicadas)
create trigger trg_oficinas_updated_at
before update on public.oficinas
for each row execute function public.tg_set_updated_at();

create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.tg_set_updated_at();

-- ============================================================================
-- Grants: permitir leitura a usuários autenticados
-- ============================================================================
grant usage on schema public to anon, authenticated;

-- As políticas RLS vão controlar o acesso por linha; as grants só habilitam
-- o schema. Conceder acesso amplo nas tabelas é seguro porque RLS filtra.
alter table public.oficinas enable row level security;
alter table public.profiles enable row level security;

-- ============================================================================
-- Políticas RLS iniciais (oficinas e profiles)
-- ============================================================================
-- profiles: cada usuário vê apenas seu próprio profile
create policy "profiles_select_own_or_same_oficina"
on public.profiles for select
to authenticated
using (
  id = auth.uid()
  or oficina_id = public.get_my_oficina_id()
);

-- profiles: somente admin pode inserir/atualizar/excluir dentro da própria oficina
create policy "profiles_admin_insert"
on public.profiles for insert
to authenticated
with check (
  public.is_admin()
  and oficina_id = public.get_my_oficina_id()
);

create policy "profiles_admin_update"
on public.profiles for update
to authenticated
using (
  public.is_admin() and oficina_id = public.get_my_oficina_id()
)
with check (
  public.is_admin() and oficina_id = public.get_my_oficina_id()
);

create policy "profiles_admin_delete"
on public.profiles for delete
to authenticated
using (
  public.is_admin() and id <> auth.uid()
);

-- oficinas: cada usuário vê a própria oficina
create policy "oficinas_select_own"
on public.oficinas for select
to authenticated
using (id = public.get_my_oficina_id());

-- oficinas: somente admin pode atualizar
create policy "oficinas_admin_update"
on public.oficinas for update
to authenticated
using (public.is_admin() and id = public.get_my_oficina_id())
with check (public.is_admin() and id = public.get_my_oficina_id());

-- =============================================================================
-- Fim da migration 0001
-- =============================================================================
