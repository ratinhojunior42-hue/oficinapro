-- =============================================================================
-- Seed: Oficina demo com dados de exemplo
-- =============================================================================
-- Cria:
--  - 1 oficina demo
--  - 1 admin + 1 operacional (vinculados a auth.users "fake")
--  - 5 clientes
--  - 10 veículos
--  - 20 peças
--  - 5 OS em estados variados
-- =============================================================================

-- ============================================================================
-- Oficina demo
-- ============================================================================
insert into public.oficinas (id, nome, cnpj, endereco, telefone, config_geral)
values (
  '00000000-0000-0000-0000-000000000001'::uuid,
  'Oficina Demo',
  '12.345.678/0001-90',
  'Rua das Oficinas, 123 — São Paulo/SP',
  '(11) 99999-0000',
  '{"horario":"08:00-18:00","tema_padrao":"claro"}'::jsonb
) on conflict (id) do nothing;

-- ============================================================================
-- Usuários de demo (auth.users)
-- ============================================================================
-- Em produção, use o signup via Supabase. Aqui inserimos direto no auth.users
-- para que o seed funcione localmente com `supabase db reset`.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token
)
values
  ('00000000-0000-0000-0000-000000000000',
   '11111111-1111-1111-1111-111111111111',
   'authenticated', 'authenticated',
   'admin@oficinapro.demo',
   crypt('admin123', gen_salt('bf')),
   now(), '{"provider":"email","providers":["email"]}', '{}',
   now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000',
   '22222222-2222-2222-2222-222222222222',
   'authenticated', 'authenticated',
   'operacional@oficinapro.demo',
   crypt('operacional123', gen_salt('bf')),
   now(), '{"provider":"email","providers":["email"]}', '{}',
   now(), now(), '', '', '', '')
on conflict (id) do nothing;

-- Profiles
insert into public.profiles (id, oficina_id, full_name, role, phone)
values
  ('11111111-1111-1111-1111-111111111111',
   '00000000-0000-0000-0000-000000000001',
   'Administrador Demo', 'admin', '(11) 99000-0001'),
  ('22222222-2222-2222-2222-222222222222',
   '00000000-0000-0000-0000-000000000001',
   'Operacional Demo', 'operacional', '(11) 99000-0002')
on conflict (id) do nothing;

-- ============================================================================
-- Clientes
-- ============================================================================
insert into public.clientes (id, oficina_id, nome, cpf_cnpj, telefone, whatsapp, email, endereco, lgpd_consentimento, lgpd_consentimento_data, observacoes)
values
  ('aaaaaaaa-0000-0000-0000-000000000001',
   '00000000-0000-0000-0000-000000000001',
   'João da Silva', '123.456.789-01',
   '(11) 98888-0001', '(11) 98888-0001', 'joao@example.com',
   'Av. Paulista, 1000', true, now(), 'Cliente desde 2020'),
  ('aaaaaaaa-0000-0000-0000-000000000002',
   '00000000-0000-0000-0000-000000000001',
   'Maria Oliveira', '234.567.890-12',
   '(11) 98888-0002', '(11) 98888-0002', 'maria@example.com',
   'Rua Augusta, 200', true, now(), null),
  ('aaaaaaaa-0000-0000-0000-000000000003',
   '00000000-0000-0000-0000-000000000001',
   'Pedro Santos', '345.678.901-23',
   '(11) 98888-0003', '(11) 98888-0003', null,
   'Rua Oscar Freire, 300', true, now(), null),
  ('aaaaaaaa-0000-0000-0000-000000000004',
   '00000000-0000-0000-0000-000000000001',
   'Ana Pereira', '456.789.012-34',
   '(11) 98888-0004', '(11) 98888-0004', 'ana@example.com',
   'Av. Brigadeiro, 400', false, null, 'Aguardando envio do termo LGPD'),
  ('aaaaaaaa-0000-0000-0000-000000000005',
   '00000000-0000-0000-0000-000000000001',
   'Carlos Mendes', '567.890.123-45',
   '(11) 98888-0005', '(11) 98888-0005', 'carlos@example.com',
   'Rua Haddock Lobo, 500', true, now(), null)
on conflict (id) do nothing;

-- ============================================================================
-- Veículos (10 — dois por cliente)
-- ============================================================================
insert into public.veiculos (id, cliente_id_atual, oficina_id, placa, marca, modelo, ano, cor, chassi, observacoes)
values
  ('bbbbbbbb-0000-0000-0000-000000000001',
   'aaaaaaaa-0000-0000-0000-000000000001',
   '00000000-0000-0000-0000-000000000001',
   'ABC1D23', 'Toyota', 'Corolla', 2020, 'Prata', '9BWXX12345', null),
  ('bbbbbbbb-0000-0000-0000-000000000002',
   'aaaaaaaa-0000-0000-0000-000000000001',
   '00000000-0000-0000-0000-000000000001',
   'DEF4E56', 'Honda', 'Civic', 2019, 'Preto', '9BWXX67890', null),
  ('bbbbbbbb-0000-0000-0000-000000000003',
   'aaaaaaaa-0000-0000-0000-000000000002',
   '00000000-0000-0000-0000-000000000001',
   'GHI7F89', 'Volkswagen', 'Gol', 2018, 'Branco', '9BWXX11111', null),
  ('bbbbbbbb-0000-0000-0000-000000000004',
   'aaaaaaaa-0000-0000-0000-000000000002',
   '00000000-0000-0000-0000-000000000001',
   'JKL0G12', 'Fiat', 'Uno', 2015, 'Vermelho', '9BWXX22222', null),
  ('bbbbbbbb-0000-0000-0000-000000000005',
   'aaaaaaaa-0000-0000-0000-000000000003',
   '00000000-0000-0000-0000-000000000001',
   'MNO3H34', 'Ford', 'Ka', 2017, 'Azul', '9BWXX33333', null),
  ('bbbbbbbb-0000-0000-0000-000000000006',
   'aaaaaaaa-0000-0000-0000-000000000003',
   '00000000-0000-0000-0000-000000000001',
   'PQR6I56', 'Chevrolet', 'Onix', 2021, 'Prata', '9BWXX44444', null),
  ('bbbbbbbb-0000-0000-0000-000000000007',
   'aaaaaaaa-0000-0000-0000-000000000004',
   '00000000-0000-0000-0000-000000000001',
   'STU9J78', 'Renault', 'Kwid', 2022, 'Branco', '9BWXX55555', null),
  ('bbbbbbbb-0000-0000-0000-000000000008',
   'aaaaaaaa-0000-0000-0000-000000000004',
   '00000000-0000-0000-0000-000000000001',
   'VWX2K90', 'Hyundai', 'HB20', 2020, 'Cinza', '9BWXX66666', null),
  ('bbbbbbbb-0000-0000-0000-000000000009',
   'aaaaaaaa-0000-0000-0000-000000000005',
   '00000000-0000-0000-0000-000000000001',
   'YZA5L01', 'Nissan', 'Versa', 2023, 'Preto', '9BWXX77777', null),
  ('bbbbbbbb-0000-0000-0000-000000000010',
   'aaaaaaaa-0000-0000-0000-000000000005',
   '00000000-0000-0000-0000-000000000001',
   'BCD8M23', 'Jeep', 'Renegade', 2022, 'Verde', '9BWXX88888', null)
on conflict (id) do nothing;

-- ============================================================================
-- Peças (20)
-- ============================================================================
insert into public.pecas (id, oficina_id, codigo, descricao, quantidade, estoque_minimo, custo, preco_venda)
values
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0001', 'Óleo Motor 5W30 Sintético 1L', 30, 10, 25.00, 55.00),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0002', 'Filtro de Óleo', 50, 15, 8.00, 22.00),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0003', 'Filtro de Ar', 40, 10, 15.00, 38.00),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0004', 'Pastilha de Freio Dianteira', 20, 5, 65.00, 145.00),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0005', 'Pastilha de Freio Traseira', 18, 5, 55.00, 120.00),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0006', 'Disco de Freio', 12, 4, 180.00, 350.00),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0007', 'Correia Dentada', 15, 3, 90.00, 210.00),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0008', 'Vela de Ignição', 60, 20, 12.00, 28.00),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0009', 'Bateria 60Ah', 8, 3, 280.00, 480.00),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0010', 'Pneu Aro 15', 16, 4, 350.00, 580.00),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0011', 'Amortecedor Dianteiro', 10, 2, 320.00, 620.00),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0012', 'Amortecedor Traseiro', 10, 2, 290.00, 560.00),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0013', 'Mola Esportiva', 8, 2, 410.00, 780.00),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0014', 'Limpador de Para-brisa', 35, 10, 18.00, 42.00),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0015', 'Farol Dianteiro LD', 6, 2, 220.00, 420.00),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0016', 'Farol Dianteiro LE', 6, 2, 220.00, 420.00),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0017', 'Lanterna Traseira', 12, 3, 95.00, 195.00),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0018', 'Radiador', 5, 1, 450.00, 880.00),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0019', 'Mangueira Superior do Radiador', 14, 4, 35.00, 75.00),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'P-0020', 'Aditivo Radiador 1L', 25, 8, 18.00, 40.00)
on conflict (oficina_id, codigo) do nothing;

-- ============================================================================
-- Ordens de Serviço (5, em estados variados)
-- ============================================================================
insert into public.ordens_servico (
  id, oficina_id, cliente_id, veiculo_id, status, descricao,
  data_abertura, data_aprovacao, data_conclusao,
  valor_total, desconto, forma_pagamento, created_by
)
values
  -- 1. Em orçamento
  ('cccccccc-0000-0000-0000-000000000001',
   '00000000-0000-0000-0000-000000000001',
   'aaaaaaaa-0000-0000-0000-000000000001',
   'bbbbbbbb-0000-0000-0000-000000000001',
   'orcamento',
   'Revisão periódica + troca de óleo', now() - interval '2 days', null, null,
   250.00, 0, null,
   '11111111-1111-1111-1111-111111111111'),
  -- 2. Aprovada
  ('cccccccc-0000-0000-0000-000000000002',
   '00000000-0000-0000-0000-000000000001',
   'aaaaaaaa-0000-0000-0000-000000000002',
   'bbbbbbbb-0000-0000-0000-000000000003',
   'aprovada',
   'Troca de pastilhas de freio', now() - interval '5 days', now() - interval '4 days', null,
   480.00, 0, 'pix',
   '11111111-1111-1111-1111-111111111111'),
  -- 3. Em andamento
  ('cccccccc-0000-0000-0000-000000000003',
   '00000000-0000-0000-0000-000000000001',
   'aaaaaaaa-0000-0000-0000-000000000003',
   'bbbbbbbb-0000-0000-0000-000000000005',
   'em_andamento',
   'Substituição correia dentada + revisão', now() - interval '7 days', now() - interval '6 days', null,
   720.00, 0, 'cartao',
   '11111111-1111-1111-1111-111111111111'),
  -- 4. Concluída
  ('cccccccc-0000-0000-0000-000000000004',
   '00000000-0000-0000-0000-000000000001',
   'aaaaaaaa-0000-0000-0000-000000000004',
   'bbbbbbbb-0000-0000-0000-000000000007',
   'concluida',
   'Troca de bateria', now() - interval '15 days', now() - interval '14 days', now() - interval '13 days',
   480.00, 0, 'dinheiro',
   '11111111-1111-1111-1111-111111111111'),
  -- 5. Cancelada
  ('cccccccc-0000-0000-0000-000000000005',
   '00000000-0000-0000-0000-000000000001',
   'aaaaaaaa-0000-0000-0000-000000000005',
   'bbbbbbbb-0000-0000-0000-000000000009',
   'cancelada',
   'Orçamento para pintura de capô', now() - interval '30 days', null, null,
   1800.00, 0, null,
   '11111111-1111-1111-1111-111111111111')
on conflict (id) do nothing;

-- Itens das OSs concluídas e em andamento (exemplo)
insert into public.os_itens (os_id, tipo, peca_id, descricao, quantidade, valor_unitario)
select 'cccccccc-0000-0000-0000-000000000004'::uuid, 'peca', p.id, p.descricao, 1, p.preco_venda
from public.pecas p where p.codigo = 'P-0009'
on conflict do nothing;

insert into public.os_itens (os_id, tipo, peca_id, descricao, quantidade, valor_unitario)
select 'cccccccc-0000-0000-0000-000000000004'::uuid, 'servico', null, 'Mão de obra — troca de bateria', 1, 100.00
on conflict do nothing;

-- ============================================================================
-- Automation settings e approval_queue de exemplo (somente admin lê)
-- ============================================================================
insert into public.automation_settings (oficina_id, agente, config)
values
  ('00000000-0000-0000-0000-000000000001', 'agente_orcamentos',
   '{"aprovacao_automatica":false,"modelo":"claude-haiku-4-5"}'::jsonb),
  ('00000000-0000-0000-0000-000000000001', 'agente_estoque',
   '{"alerta_estoque_minimo":true,"sugerir_reposicao_automatico":false}'::jsonb)
on conflict (oficina_id, agente) do nothing;

insert into public.approval_queue (oficina_id, agente, acao, payload, status)
values
  ('00000000-0000-0000-0000-000000000001', 'agente_estoque', 'sugerir_reposicao',
   '{"peca_codigo":"P-0009","quantidade_sugerida":5}'::jsonb, 'pendente');

-- =============================================================================
-- Fim do seed
-- =============================================================================
