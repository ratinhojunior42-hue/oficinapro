/**
 * Tipagem das tabelas do Supabase para uso com Kysely.
 *
 * Esta tipagem é mantida MANUALMENTE em sincronia com as migrations
 * em /workspace/supabase/migrations/. Kysely não gera tipos a partir do
 * SQL automaticamente — ao adicionar/renomear colunas, atualize este arquivo.
 *
 * Justificativa da escolha de Kysely (vs. Drizzle):
 *   - Schema é gerenciado por migrations SQL autoritativas (fonte única);
 *   - Kysely é um query builder puro, sem necessidade de duplicar a definição
 *     do schema (como Drizzle exigiria);
 *   - Tipos são inferidos a partir desta interface + queries específicas.
 *
 * Para colunas com DEFAULT (id, created_at, updated_at, generated columns),
 * usamos o helper `column()` que envelopa ColumnType<select, insert, update>
 * para informar ao Kysely que essas colunas são opcionais em INSERT/UPDATE.
 */
import type { ColumnType } from 'kysely';

type WithDefault<T> = ColumnType<T, T | undefined | DefaultValue, T>;
type Generated<T> = ColumnType<T, T | undefined, T>;

type DefaultValue = unknown; // sentinela para Kysely

export type UserRole = 'admin' | 'operacional';

export type OsStatus =
  | 'orcamento'
  | 'aprovada'
  | 'em_andamento'
  | 'aguardando_pecas'
  | 'aguardando_retirada'
  | 'concluida'
  | 'cancelada';

export type OsItemTipo = 'servico' | 'peca';

export type FormaPagamento = 'dinheiro' | 'pix' | 'cartao' | 'outro';

export type OrcamentoStatus = 'rascunho' | 'enviado' | 'aprovado' | 'rejeitado' | 'expirado';

export type LancamentoTipo = 'entrada' | 'saida';

export type AgendamentoStatus =
  | 'agendado'
  | 'confirmado'
  | 'em_andamento'
  | 'concluido'
  | 'cancelado';

export type ReservaStatus = 'reservada' | 'confirmada' | 'liberada';

export type ApprovalStatus = 'pendente' | 'aprovado' | 'rejeitado' | 'expirado';

// =============================================================================
// Tabelas
// =============================================================================

export interface OficinasTable {
  id: WithDefault<string>;
  nome: string;
  cnpj: string | null;
  endereco: string | null;
  telefone: string | null;
  config_geral: WithDefault<Record<string, unknown>>;
  created_at: WithDefault<Date>;
  updated_at: WithDefault<Date>;
}

export interface ProfilesTable {
  id: WithDefault<string>;
  oficina_id: string;
  full_name: string;
  role: UserRole;
  phone: string | null;
  created_at: WithDefault<Date>;
  updated_at: WithDefault<Date>;
}

export interface ClientesTable {
  id: WithDefault<string>;
  oficina_id: string;
  nome: string;
  cpf_cnpj: string | null;
  telefone: string | null;
  whatsapp: string | null;
  email: string | null;
  endereco: string | null;
  lgpd_consentimento: WithDefault<boolean>;
  lgpd_consentimento_data: Date | null;
  observacoes: string | null;
  created_at: WithDefault<Date>;
  updated_at: WithDefault<Date>;
}

export interface VeiculosTable {
  id: WithDefault<string>;
  cliente_id_atual: string;
  oficina_id: string;
  placa: string;
  marca: string | null;
  modelo: string | null;
  ano: number | null;
  cor: string | null;
  chassi: string | null;
  observacoes: string | null;
  created_at: WithDefault<Date>;
  updated_at: WithDefault<Date>;
}

export interface VeiculoHistoricoProprietariosTable {
  id: WithDefault<string>;
  veiculo_id: string;
  cliente_id: string;
  data_inicio: WithDefault<Date>;
  data_fim: Date | null;
  observacoes: string | null;
}

export interface PecasTable {
  id: WithDefault<string>;
  oficina_id: string;
  codigo: string;
  descricao: string;
  quantidade: number;
  estoque_minimo: number;
  custo: string;
  preco_venda: string;
  margem_saude: Generated<string | null>;
  updated_at: WithDefault<Date>;
  created_at: WithDefault<Date>;
}

export interface OrdensServicoTable {
  id: WithDefault<string>;
  oficina_id: string;
  cliente_id: string;
  veiculo_id: string;
  status: OsStatus;
  descricao: string | null;
  data_abertura: WithDefault<Date>;
  data_aprovacao: Date | null;
  data_conclusao: Date | null;
  valor_total: string;
  desconto: WithDefault<string>;
  desconto_observacao: string | null;
  forma_pagamento: FormaPagamento | null;
  created_by: string | null;
  updated_at: WithDefault<Date>;
  created_at: WithDefault<Date>;
}

export interface OsItensTable {
  id: WithDefault<string>;
  os_id: string;
  tipo: OsItemTipo;
  peca_id: string | null;
  descricao: string;
  quantidade: string;
  valor_unitario: string;
  valor_total: Generated<string>;
}

export interface OsTimelineTable {
  id: WithDefault<string>;
  os_id: string;
  evento: string;
  autor_id: string | null;
  dados_anteriores: Record<string, unknown> | null;
  dados_novos: Record<string, unknown> | null;
  created_at: WithDefault<Date>;
}

export interface OrcamentosTable {
  id: WithDefault<string>;
  oficina_id: string;
  os_id: string;
  versao: number;
  status: WithDefault<OrcamentoStatus>;
  ip_aprovacao: string | null;
  timestamp_aprovacao: Date | null;
  codigo_validacao: string | null;
  codigo_expira_em: Date | null;
  created_by: string | null;
  created_at: WithDefault<Date>;
  updated_at: WithDefault<Date>;
}

export interface OrcamentoItensTable {
  id: WithDefault<string>;
  orcamento_id: string;
  descricao: string;
  quantidade: string;
  valor_unitario: string;
  valor_total: Generated<string>;
}

export interface FinanceiroLancamentosTable {
  id: WithDefault<string>;
  oficina_id: string;
  tipo: LancamentoTipo;
  categoria: string;
  descricao: string | null;
  valor: string;
  data: WithDefault<Date>;
  os_id: string | null;
  created_by: string | null;
  created_at: WithDefault<Date>;
}

export interface AgendamentosTable {
  id: WithDefault<string>;
  oficina_id: string;
  cliente_id: string;
  veiculo_id: string | null;
  mecanico_id: string | null;
  servico_descricao: string;
  data_hora: Date;
  duracao_minutos: number;
  status: WithDefault<AgendamentoStatus>;
  observacoes: string | null;
  created_at: WithDefault<Date>;
  updated_at: WithDefault<Date>;
}

export interface ReservasEstoqueTable {
  id: WithDefault<string>;
  peca_id: string;
  os_id: string;
  quantidade: number;
  status: WithDefault<ReservaStatus>;
  created_at: WithDefault<Date>;
  updated_at: WithDefault<Date>;
}

export interface ApprovalQueueTable {
  id: WithDefault<string>;
  oficina_id: string;
  agente: string;
  acao: string;
  payload: WithDefault<Record<string, unknown>>;
  status: WithDefault<ApprovalStatus>;
  decidido_por: string | null;
  decidido_em: Date | null;
  created_at: WithDefault<Date>;
  updated_at: WithDefault<Date>;
}

export interface AgentExecutionsLogTable {
  id: WithDefault<string>;
  oficina_id: string | null;
  agente: string;
  acao: string;
  dados: WithDefault<Record<string, unknown>>;
  resultado: string | null;
  created_at: WithDefault<Date>;
}

export interface AutomationSettingsTable {
  id: WithDefault<string>;
  oficina_id: string;
  agente: string;
  config: WithDefault<Record<string, unknown>>;
  created_at: WithDefault<Date>;
  updated_at: WithDefault<Date>;
}

export interface ImportHistoryTable {
  id: WithDefault<string>;
  oficina_id: string;
  tipo: string;
  conteudo_original: string | null;
  resultado: WithDefault<Record<string, unknown>>;
  created_by: string | null;
  created_at: WithDefault<Date>;
}

// =============================================================================
// Database interface (usada por Kysely<DB>)
// =============================================================================
export interface Database {
  oficinas: OficinasTable;
  profiles: ProfilesTable;
  clientes: ClientesTable;
  veiculos: VeiculosTable;
  veiculo_historico_proprietarios: VeiculoHistoricoProprietariosTable;
  pecas: PecasTable;
  ordens_servico: OrdensServicoTable;
  os_itens: OsItensTable;
  os_timeline: OsTimelineTable;
  orcamentos: OrcamentosTable;
  orcamento_itens: OrcamentoItensTable;
  financeiro_lancamentos: FinanceiroLancamentosTable;
  agendamentos: AgendamentosTable;
  reservas_estoque: ReservasEstoqueTable;
  approval_queue: ApprovalQueueTable;
  agent_executions_log: AgentExecutionsLogTable;
  automation_settings: AutomationSettingsTable;
  import_history: ImportHistoryTable;
}

// Helper para INSERT com defaults (cast seguro)
export type Insert<T extends keyof Database> = {
  [K in keyof Database[T]]?: Database[T][K] extends ColumnType<infer _S, infer I, infer _U> ? I : Database[T][K];
};
