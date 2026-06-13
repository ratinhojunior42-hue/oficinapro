/**
 * Types do dominio OficinaPRO.
 *
 * Mantemos o dominio bem tipado para que o swap mocks -> API real
 * seja trivial (a camada services/api.ts e a unica a ser reescrita).
 */
import type { OsStatus } from '@/lib/margin';

export type Role = 'admin' | 'operacional';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  createdAt: string;
  avatarColor: string;
}

export interface AuthSession {
  user: User;
  profile: Role;
  loggedAt: string;
}

export interface Client {
  id: string;
  name: string;
  type: 'PF' | 'PJ';
  cpfCnpj: string;
  phone: string;
  email: string;
  address: string;
  /** Flags LGPD - consentimentos granulares */
  lgpd: {
    marketing: boolean;
    dataSharing: boolean;
    communications: boolean;
    consentedAt: string | null;
  };
  notes: string;
  createdAt: string;
}

export interface Vehicle {
  id: string;
  plate: string;
  brand: string;
  model: string;
  year: number;
  color: string;
  km: number;
  /** Cliente atual (dono) */
  currentOwnerId: string;
  /** Historico de proprietarios - rastreabilidade do veiculo */
  ownershipHistory: Array<{
    ownerId: string;
    ownerName: string;
    fromDate: string;
    toDate: string | null;
  }>;
  /** Historico de servicos independente do dono */
  serviceHistory: Array<{
    osId: string;
    date: string;
    description: string;
    km: number;
  }>;
  notes: string;
  createdAt: string;
}

export interface StockItem {
  id: string;
  code: string;
  name: string;
  category: string;
  unit: string; // un, pç, L, kg
  quantity: number;
  minQuantity: number;
  costPrice: number;
  salePrice: number;
  supplier: string;
  location: string;
  /** Margem calculada: (salePrice - costPrice) / salePrice */
  margin: number;
  /** Saida media diaria calculada (mock) */
  avgDailyConsumption: number;
  /** Sugestao de compra: true se quantity < minQuantity */
  needsReplenishment: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OsItem {
  id: string;
  type: 'servico' | 'peca';
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
  stockItemId?: string;
}

export interface OsTimelineEntry {
  id: string;
  ts: string;
  userId: string;
  userName: string;
  action: string;
  details?: string;
}

export interface ServiceOrder {
  id: string;
  /** Numero sequencial amigavel - 000123 */
  number: string;
  clientId: string;
  vehicleId: string;
  description: string;
  complaint: string;
  diagnosis: string;
  status: OsStatus;
  items: OsItem[];
  total: number;
  estimatedDelivery: string | null;
  startedAt: string | null;
  completedAt: string | null;
  timeline: OsTimelineEntry[];
  approvalIp: string | null;
  approvalCode: string | null;
  approvalAt: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type OrcamentoPaymentMethod = 'dinheiro' | 'pix' | 'cartao' | 'boleto';

export interface OrcamentoItem {
  id: string;
  type: 'servico' | 'peca';
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
  stockItemId?: string;
}

export interface OrcamentoVersion {
  version: number;
  createdAt: string;
  reason: string;
  items: OrcamentoItem[];
  discount: number;
  paymentMethod: OrcamentoPaymentMethod;
  notes: string;
}

export interface Orcamento {
  id: string;
  number: string;
  clientId: string;
  vehicleId: string;
  status: 'rascunho' | 'enviado' | 'aprovado' | 'rejeitado' | 'expirado';
  items: OrcamentoItem[];
  subtotal: number;
  /** Desconto so aplicavel para pagamento em dinheiro (regra 6.8) */
  discount: number;
  paymentMethod: OrcamentoPaymentMethod;
  total: number;
  notes: string;
  validity: string; // ISO date
  /** Historico de versionamento automatico pos-envio */
  versions: OrcamentoVersion[];
  /** Aprovacao legal: IP + timestamp + codigo SMS/WhatsApp */
  approval: {
    ip: string | null;
    code: string | null;
    codeChannel: 'sms' | 'whatsapp' | null;
    approvedAt: string | null;
  } | null;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FinanceEntry {
  id: string;
  type: 'entrada' | 'saida';
  category: string;
  description: string;
  amount: number;
  date: string;
  paymentMethod: OrcamentoPaymentMethod;
  osId?: string;
  orcamentoId?: string;
  createdAt: string;
}

export interface AgendaEvent {
  id: string;
  title: string;
  clientId: string;
  vehicleId: string;
  osId?: string;
  start: string; // ISO
  end: string;
  mechanicId: string;
  mechanicName: string;
  status: 'agendado' | 'confirmado' | 'em_andamento' | 'concluido' | 'cancelado';
  notes: string;
}

export interface ImportLogEntry {
  id: string;
  source: 'caderno' | 'csv' | 'manual';
  fileName: string;
  rawText: string;
  parsedItems: Array<{
    type: 'cliente' | 'veiculo' | 'os' | 'peca';
    label: string;
    success: boolean;
  }>;
  status: 'sucesso' | 'parcial' | 'erro';
  userId: string;
  userName: string;
  createdAt: string;
  durationMs: number;
}

export interface Settings {
  oficina: {
    name: string;
    cnpj: string;
    phone: string;
    address: string;
    email: string;
  };
  integrations: {
    evolutionApiUrl: string;
    evolutionApiKey: string;
    anthropicKey: string;
  };
  business: {
    defaultWarrantyDays: number;
    /** Limite maximo de desconto (%). A regra 6.8 so permite desconto para dinheiro. */
    maxDiscountPercent: number;
    validityDays: number;
  };
  theme: {
    mode: 'light' | 'dark' | 'system';
  };
}

export interface DashboardKpis {
  osAbertas: number;
  osAndamento: number;
  osAguardandoPecas: number;
  osConcluidasHoje: number;
  faturamentoDia: number;
  faturamentoMes: number;
  ticketMedio: number;
  margemMedia: number;
  agendamentosHoje: number;
  alertasEstoque: number;
  variacaoFaturamento: number; // % vs ontem
}
