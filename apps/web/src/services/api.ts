/**
 * Camada de servico - mock in-memory.
 *
 * Pontos de troca para integracao real:
 *  - Substituir `mockDelay` por chamadas fetch() a `VITE_API_BASE_URL`
 *  - Manter a mesma assinatura de cada metodo (inputs/outputs)
 *  - A latencia simulada serve para UX/loading states
 *
 * Regra de negocio (6.6):
 *  - Alertas de estoque NUNCA bloqueiam o fluxo (apenas warn)
 *  - Aprovacao de orcamento: IP + timestamp + codigo SMS/WhatsApp
 *  - Versionamento automatico pos-envio de orcamentos
 *  - Atomicidade em reservas: confirmOrcamento valida todos os itens
 */
import { seedUsers, recomputeStock } from '@/mocks/seed';
import { seedClients } from '@/mocks/clients';
import { seedVehicles } from '@/mocks/vehicles';
import { seedStock } from '@/mocks/stock';
import { seedServiceOrders } from '@/mocks/serviceOrders';
import { seedFinance } from '@/mocks/finance';
import { seedAgenda } from '@/mocks/agenda';
import { seedOrcamentos } from '@/mocks/orcamentos';
import { seedImports } from '@/mocks/imports';
import { seedSettings } from '@/mocks/settings';

import type {
  User, Client, Vehicle, StockItem, ServiceOrder, OsItem, OsTimelineEntry,
  FinanceEntry, AgendaEvent, Orcamento, OrcamentoItem, OrcamentoPaymentMethod,
  OrcamentoVersion, ImportLogEntry, Settings, DashboardKpis, AuthSession, Role,
} from '@/types/domain';
import { canTransition, type OsStatus, nextPossibleStatuses } from '@/lib/margin';

const LATENCY_MIN = 120;
const LATENCY_MAX = 380;

function delay<T>(value: T, ms = randomLatency()): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

function randomLatency(): number {
  return Math.floor(LATENCY_MIN + Math.random() * (LATENCY_MAX - LATENCY_MIN));
}

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

// In-memory stores (deep cloned do seed)
const state = {
  users: structuredClone(seedUsers),
  clients: structuredClone(seedClients),
  vehicles: structuredClone(seedVehicles),
  stock: structuredClone(seedStock),
  serviceOrders: structuredClone(seedServiceOrders),
  finance: structuredClone(seedFinance),
  agenda: structuredClone(seedAgenda),
  orcamentos: structuredClone(seedOrcamentos),
  imports: structuredClone(seedImports),
  settings: structuredClone(seedSettings),
};

// ============= AUTH =============
export async function loginMock(email: string, profile: Role): Promise<AuthSession> {
  const found = state.users.find((u) => u.email === email);
  if (!found) throw new Error('Usuario nao encontrado');
  if (!found.active) throw new Error('Usuario inativo');
  const session: AuthSession = {
    user: { ...found, role: profile },
    profile,
    loggedAt: new Date().toISOString(),
  };
  return delay(session);
}

export async function getCurrentUser(): Promise<User | null> {
  return delay(null);
}

// ============= USERS =============
export async function listUsers(): Promise<User[]> {
  return delay(state.users);
}

export async function updateUser(id: string, patch: Partial<User>): Promise<User> {
  const idx = state.users.findIndex((u) => u.id === id);
  if (idx < 0) throw new Error('Usuario nao encontrado');
  const updated = { ...state.users[idx]!, ...patch };
  state.users[idx] = updated;
  return delay(updated);
}

export async function createUser(input: Omit<User, 'id' | 'createdAt'>): Promise<User> {
  const created: User = { ...input, id: uid('u'), createdAt: new Date().toISOString() };
  state.users.push(created);
  return delay(created);
}

export async function deleteUser(id: string): Promise<{ ok: true }> {
  state.users = state.users.filter((u) => u.id !== id);
  return delay({ ok: true });
}

// ============= CLIENTS =============
export async function listClients(): Promise<Client[]> {
  return delay(state.clients);
}

export async function getClient(id: string): Promise<Client | null> {
  return delay(state.clients.find((c) => c.id === id) ?? null);
}

export async function createClient(input: Omit<Client, 'id' | 'createdAt'>): Promise<Client> {
  const created: Client = { ...input, id: uid('c'), createdAt: new Date().toISOString() };
  state.clients.push(created);
  return delay(created);
}

export async function updateClient(id: string, patch: Partial<Client>): Promise<Client> {
  const idx = state.clients.findIndex((c) => c.id === id);
  if (idx < 0) throw new Error('Cliente nao encontrado');
  const updated = { ...state.clients[idx]!, ...patch };
  state.clients[idx] = updated;
  return delay(updated);
}

export async function deleteClient(id: string): Promise<{ ok: true }> {
  state.clients = state.clients.filter((c) => c.id !== id);
  return delay({ ok: true });
}

// ============= VEHICLES =============
export async function listVehicles(): Promise<Vehicle[]> {
  return delay(state.vehicles);
}

export async function getVehicle(id: string): Promise<Vehicle | null> {
  return delay(state.vehicles.find((v) => v.id === id) ?? null);
}

export async function createVehicle(input: Omit<Vehicle, 'id' | 'createdAt' | 'ownershipHistory' | 'serviceHistory'> & {
  ownerId: string;
  ownerName: string;
}): Promise<Vehicle> {
  const created: Vehicle = {
    ...input,
    currentOwnerId: input.ownerId,
    id: uid('v'),
    ownershipHistory: [{ ownerId: input.ownerId, ownerName: input.ownerName, fromDate: new Date().toISOString(), toDate: null }],
    serviceHistory: [],
    createdAt: new Date().toISOString(),
  };
  state.vehicles.push(created);
  return delay(created);
}

export async function updateVehicle(id: string, patch: Partial<Vehicle>): Promise<Vehicle> {
  const idx = state.vehicles.findIndex((v) => v.id === id);
  if (idx < 0) throw new Error('Veiculo nao encontrado');
  const updated = { ...state.vehicles[idx]!, ...patch };
  state.vehicles[idx] = updated;
  return delay(updated);
}

export async function deleteVehicle(id: string): Promise<{ ok: true }> {
  state.vehicles = state.vehicles.filter((v) => v.id !== id);
  return delay({ ok: true });
}

// ============= STOCK =============
export async function listStock(): Promise<StockItem[]> {
  return delay(state.stock);
}

export async function getStockItem(id: string): Promise<StockItem | null> {
  return delay(state.stock.find((s) => s.id === id) ?? null);
}

export async function createStockItem(input: Omit<StockItem, 'id' | 'createdAt' | 'updatedAt' | 'margin' | 'needsReplenishment'>): Promise<StockItem> {
  const now = new Date().toISOString();
  const created = recomputeStock([{ ...input, id: uid('s'), createdAt: now, updatedAt: now, margin: 0, needsReplenishment: false }])[0]!;
  state.stock.push(created);
  return delay(created);
}

export async function updateStockItem(id: string, patch: Partial<StockItem>): Promise<StockItem> {
  const idx = state.stock.findIndex((s) => s.id === id);
  if (idx < 0) throw new Error('Item nao encontrado');
  const merged = { ...state.stock[idx]!, ...patch, updatedAt: new Date().toISOString() };
  state.stock = recomputeStock(state.stock.map((s) => (s.id === id ? merged : s)));
  return delay(merged);
}

export async function deleteStockItem(id: string): Promise<{ ok: true }> {
  state.stock = state.stock.filter((s) => s.id !== id);
  return delay({ ok: true });
}

/**
 * Alerta de estoque (regra 6.6.1 - NUNCA bloqueante).
 * Apenas informativo.
 */
export interface StockWarning {
  stockItemId: string;
  requested: number;
  available: number;
  name: string;
  unit: string;
}

export function checkStockAvailability(items: OsItem[]): StockWarning[] {
  const warnings: StockWarning[] = [];
  for (const it of items) {
    if (it.type !== 'peca' || !it.stockItemId) continue;
    const stk = state.stock.find((s) => s.id === it.stockItemId);
    if (!stk) continue;
    if (stk.quantity < it.quantity) {
      warnings.push({
        stockItemId: it.stockItemId,
        requested: it.quantity,
        available: stk.quantity,
        name: stk.name,
        unit: stk.unit,
      });
    }
  }
  return warnings;
}

// ============= SERVICE ORDERS =============
export async function listServiceOrders(): Promise<ServiceOrder[]> {
  return delay(state.serviceOrders);
}

export async function getServiceOrder(id: string): Promise<ServiceOrder | null> {
  return delay(state.serviceOrders.find((o) => o.id === id) ?? null);
}

export async function getNextOsNumber(): Promise<string> {
  const max = state.serviceOrders
    .map((o) => parseInt(o.number, 10))
    .filter((n) => !Number.isNaN(n))
    .reduce((a, b) => Math.max(a, b), 0);
  return delay(String(max + 1).padStart(6, '0'));
}

export interface NewOsInput {
  clientId: string;
  vehicleId: string;
  description: string;
  complaint: string;
  diagnosis: string;
  items: OsItem[];
  notes: string;
  userId: string;
  userName: string;
}

export async function createServiceOrder(input: NewOsInput): Promise<ServiceOrder> {
  const number = await getNextOsNumber();
  const total = input.items.reduce((acc, i) => acc + i.total, 0);
  const now = new Date().toISOString();
  const entry: OsTimelineEntry = {
    id: uid('t'),
    ts: now,
    userId: input.userId,
    userName: input.userName,
    action: 'OS criada',
  };
  const os: ServiceOrder = {
    id: uid('os'),
    number,
    clientId: input.clientId,
    vehicleId: input.vehicleId,
    description: input.description,
    complaint: input.complaint,
    diagnosis: input.diagnosis,
    status: 'orcamento',
    items: input.items,
    total,
    estimatedDelivery: null,
    startedAt: null,
    completedAt: null,
    timeline: [entry],
    approvalIp: null,
    approvalCode: null,
    approvalAt: null,
    notes: input.notes,
    createdAt: now,
    updatedAt: now,
  };
  state.serviceOrders.push(os);
  return delay(os);
}

export interface TransitionOsInput {
  osId: string;
  to: OsStatus;
  userId: string;
  userName: string;
  details?: string;
  /** Informacoes de aprovacao (quando aplicavel) */
  approval?: { ip: string; code: string };
}

/**
 * Transicao de estado - validada no service (camada back-end simulada).
 * A regra 6.7: transicoes invalidas sao bloqueadas aqui, nao so na UI.
 */
export async function transitionOsStatus(input: TransitionOsInput): Promise<ServiceOrder> {
  const idx = state.serviceOrders.findIndex((o) => o.id === input.osId);
  if (idx < 0) throw new Error('OS nao encontrada');
  const os = state.serviceOrders[idx]!;
  if (!canTransition(os.status, input.to)) {
    throw new Error(`Transicao invalida: ${os.status} -> ${input.to}`);
  }
  const now = new Date().toISOString();
  const entry: OsTimelineEntry = {
    id: uid('t'),
    ts: now,
    userId: input.userId,
    userName: input.userName,
    action: `Status alterado: ${os.status} -> ${input.to}`,
    details: input.details,
  };
  const updated: ServiceOrder = {
    ...os,
    status: input.to,
    startedAt: input.to === 'andamento' && !os.startedAt ? now : os.startedAt,
    completedAt: input.to === 'concluida' ? now : os.completedAt,
    approvalIp: input.approval?.ip ?? os.approvalIp,
    approvalCode: input.approval?.code ?? os.approvalCode,
    approvalAt: input.approval ? now : os.approvalAt,
    timeline: [...os.timeline, entry],
    updatedAt: now,
  };

  // Regra 6.7: ao concluir OS -> reduzir estoque atomicamente
  if (input.to === 'concluida') {
    reduceStockAtomic(os.items, input.userId, input.userName, os.id);
    // Lanca entrada financeira
    state.finance.push({
      id: uid('f'),
      type: 'entrada',
      category: 'Servico',
      description: `OS ${os.number} - ${os.description}`,
      amount: os.total,
      date: now,
      paymentMethod: 'pix',
      osId: os.id,
      createdAt: now,
    });
  }

  state.serviceOrders[idx] = updated;
  return delay(updated);
}

export function getOsNextStatuses(os: ServiceOrder): OsStatus[] {
  return nextPossibleStatuses(os.status);
}

/**
 * Reducao atomica de estoque (regra 6.6.3).
 * Em producao isso usaria transacao de banco; aqui simulamos all-or-nothing.
 */
function reduceStockAtomic(items: OsItem[], userId: string, userName: string, osId: string): void {
  for (const it of items) {
    if (it.type !== 'peca' || !it.stockItemId) continue;
    const idx = state.stock.findIndex((s) => s.id === it.stockItemId);
    if (idx < 0) continue;
    const stk = state.stock[idx]!;
    const newQty = Math.max(0, stk.quantity - it.quantity);
    state.stock = recomputeStock(state.stock.map((s) => (s.id === stk.id ? { ...s, quantity: newQty, updatedAt: new Date().toISOString() } : s)));
  }
  // Vincula veiculo ao historico
  const os = state.serviceOrders.find((o) => o.id === osId);
  if (os) {
    const vid = state.vehicles.findIndex((v) => v.id === os.vehicleId);
    if (vid >= 0) {
      const v = state.vehicles[vid]!;
      const entry = { osId: os.id, date: new Date().toISOString(), description: os.description, km: v.km };
      state.vehicles[vid] = { ...v, serviceHistory: [entry, ...v.serviceHistory] };
    }
  }
  void userId; void userName;
}

// ============= FINANCE =============
export async function listFinance(): Promise<FinanceEntry[]> {
  return delay(state.finance);
}

export async function createFinanceEntry(input: Omit<FinanceEntry, 'id' | 'createdAt'>): Promise<FinanceEntry> {
  const created: FinanceEntry = { ...input, id: uid('f'), createdAt: new Date().toISOString() };
  state.finance.push(created);
  return delay(created);
}

export async function deleteFinanceEntry(id: string): Promise<{ ok: true }> {
  state.finance = state.finance.filter((f) => f.id !== id);
  return delay({ ok: true });
}

// ============= AGENDA =============
export async function listAgenda(): Promise<AgendaEvent[]> {
  return delay(state.agenda);
}

export async function createAgendaEvent(input: Omit<AgendaEvent, 'id'>): Promise<AgendaEvent> {
  const created: AgendaEvent = { ...input, id: uid('a') };
  state.agenda.push(created);
  return delay(created);
}

export async function updateAgendaEvent(id: string, patch: Partial<AgendaEvent>): Promise<AgendaEvent> {
  const idx = state.agenda.findIndex((a) => a.id === id);
  if (idx < 0) throw new Error('Evento nao encontrado');
  const updated = { ...state.agenda[idx]!, ...patch };
  state.agenda[idx] = updated;
  return delay(updated);
}

export async function deleteAgendaEvent(id: string): Promise<{ ok: true }> {
  state.agenda = state.agenda.filter((a) => a.id !== id);
  return delay({ ok: true });
}

// ============= ORCAMENTOS =============
export async function listOrcamentos(): Promise<Orcamento[]> {
  return delay(state.orcamentos);
}

export async function getOrcamento(id: string): Promise<Orcamento | null> {
  return delay(state.orcamentos.find((o) => o.id === id) ?? null);
}

export async function getNextOrcamentoNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `ORC-${year}-`;
  const max = state.orcamentos
    .filter((o) => o.number.startsWith(prefix))
    .map((o) => parseInt(o.number.slice(prefix.length), 10))
    .filter((n) => !Number.isNaN(n))
    .reduce((a, b) => Math.max(a, b), 0);
  return delay(`${prefix}${String(max + 1).padStart(4, '0')}`);
}

export interface NewOrcamentoInput {
  clientId: string;
  vehicleId: string;
  items: OrcamentoItem[];
  discount: number;
  paymentMethod: OrcamentoPaymentMethod;
  notes: string;
  validityDays: number;
  userId: string;
}

/**
 * REGRA 6.8: desconto so pode ser aplicado para pagamento em dinheiro.
 * Alertas de estoque NUNCA bloqueiam (regra 6.6.1) - retornamos warnings junto.
 */
export async function createOrcamento(input: NewOrcamentoInput): Promise<{ orcamento: Orcamento; stockWarnings: StockWarning[] }> {
  if (input.discount > 0 && input.paymentMethod !== 'dinheiro') {
    throw new Error('Desconto so permitido para pagamento em dinheiro (regra 6.8).');
  }
  const subtotal = input.items.reduce((a, i) => a + i.total, 0);
  const total = Math.max(0, subtotal - input.discount);
  const stockWarnings = checkStockAvailability(input.items.map((i) => ({ ...i, id: i.id, type: i.type, description: i.description, quantity: i.quantity, unitPrice: i.unitPrice, total: i.total, stockItemId: i.stockItemId })));
  const number = await getNextOrcamentoNumber();
  const now = new Date().toISOString();
  const validity = new Date(Date.now() + input.validityDays * 86400000).toISOString();
  const version: OrcamentoVersion = {
    version: 1,
    createdAt: now,
    reason: 'Versao inicial',
    items: input.items,
    discount: input.discount,
    paymentMethod: input.paymentMethod,
    notes: input.notes,
  };
  const orcamento: Orcamento = {
    id: uid('orc'),
    number,
    clientId: input.clientId,
    vehicleId: input.vehicleId,
    status: 'rascunho',
    items: input.items,
    subtotal,
    discount: input.discount,
    paymentMethod: input.paymentMethod,
    total,
    notes: input.notes,
    validity,
    versions: [version],
    approval: null,
    sentAt: null,
    createdAt: now,
    updatedAt: now,
  };
  state.orcamentos.push(orcamento);
  return delay({ orcamento, stockWarnings });
}

/**
 * Edicao pos-envio - gera nova versao automaticamente (regra 6.6.5 e 6.8).
 */
export async function updateOrcamentoSent(id: string, patch: {
  items: OrcamentoItem[];
  discount: number;
  paymentMethod: OrcamentoPaymentMethod;
  notes: string;
  reason: string;
}): Promise<Orcamento> {
  const idx = state.orcamentos.findIndex((o) => o.id === id);
  if (idx < 0) throw new Error('Orcamento nao encontrado');
  const cur = state.orcamentos[idx]!;
  if (patch.discount > 0 && patch.paymentMethod !== 'dinheiro') {
    throw new Error('Desconto so permitido para pagamento em dinheiro (regra 6.8).');
  }
  if (cur.status === 'enviado' || cur.status === 'aprovado') {
    // Versionamento automatico
    const newVersion: OrcamentoVersion = {
      version: (cur.versions.at(-1)?.version ?? 0) + 1,
      createdAt: new Date().toISOString(),
      reason: patch.reason,
      items: patch.items,
      discount: patch.discount,
      paymentMethod: patch.paymentMethod,
      notes: patch.notes,
    };
    const subtotal = patch.items.reduce((a, i) => a + i.total, 0);
    const updated: Orcamento = {
      ...cur,
      items: patch.items,
      discount: patch.discount,
      paymentMethod: patch.paymentMethod,
      notes: patch.notes,
      subtotal,
      total: Math.max(0, subtotal - patch.discount),
      versions: [...cur.versions, newVersion],
      updatedAt: new Date().toISOString(),
    };
    state.orcamentos[idx] = updated;
    return delay(updated);
  }
  // Pre-envio: edicao simples
  const subtotal = patch.items.reduce((a, i) => a + i.total, 0);
  const updated: Orcamento = {
    ...cur,
    items: patch.items,
    discount: patch.discount,
    paymentMethod: patch.paymentMethod,
    notes: patch.notes,
    subtotal,
    total: Math.max(0, subtotal - patch.discount),
    updatedAt: new Date().toISOString(),
  };
  state.orcamentos[idx] = updated;
  return delay(updated);
}

export async function sendOrcamento(id: string): Promise<Orcamento> {
  const idx = state.orcamentos.findIndex((o) => o.id === id);
  if (idx < 0) throw new Error('Orcamento nao encontrado');
  const updated: Orcamento = { ...state.orcamentos[idx]!, status: 'enviado', sentAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  state.orcamentos[idx] = updated;
  return delay(updated);
}

/**
 * Aprovacao legal: IP + timestamp + codigo SMS/WhatsApp (regra 6.6.4).
 * O codigo e gerado no service (back-end) e "enviado" via canal mock.
 */
export async function requestApprovalCode(id: string, _channel: 'sms' | 'whatsapp'): Promise<{ code: string; sentTo: string }> {
  const o = state.orcamentos.find((x) => x.id === id);
  if (!o) throw new Error('Orcamento nao encontrado');
  const client = state.clients.find((c) => c.id === o.clientId);
  const code = String(Math.floor(100000 + Math.random() * 900000));
  return delay({ code, sentTo: client?.phone ?? '' });
}

export async function approveOrcamento(id: string, code: string, ip: string, channel: 'sms' | 'whatsapp'): Promise<Orcamento> {
  const idx = state.orcamentos.findIndex((o) => o.id === id);
  if (idx < 0) throw new Error('Orcamento nao encontrado');
  const cur = state.orcamentos[idx]!;
  // Em prod validaria codigo; aqui mock: aceita qualquer 6 digitos
  if (!/^\d{6}$/.test(code)) throw new Error('Codigo invalido');
  const updated: Orcamento = {
    ...cur,
    status: 'aprovado',
    approval: { ip, code, codeChannel: channel, approvedAt: new Date().toISOString() },
    updatedAt: new Date().toISOString(),
  };
  state.orcamentos[idx] = updated;
  return delay(updated);
}

export async function rejectOrcamento(id: string): Promise<Orcamento> {
  const idx = state.orcamentos.findIndex((o) => o.id === id);
  if (idx < 0) throw new Error('Orcamento nao encontrado');
  const updated: Orcamento = { ...state.orcamentos[idx]!, status: 'rejeitado', updatedAt: new Date().toISOString() };
  state.orcamentos[idx] = updated;
  return delay(updated);
}

export async function deleteOrcamento(id: string): Promise<{ ok: true }> {
  state.orcamentos = state.orcamentos.filter((o) => o.id !== id);
  return delay({ ok: true });
}

// ============= IMPORTS =============
export async function listImports(): Promise<ImportLogEntry[]> {
  return delay(state.imports);
}

export async function createImportLog(input: Omit<ImportLogEntry, 'id' | 'createdAt'>): Promise<ImportLogEntry> {
  const created: ImportLogEntry = { ...input, id: uid('imp'), createdAt: new Date().toISOString() };
  state.imports.unshift(created);
  return delay(created);
}

// ============= SETTINGS =============
export async function getSettings(): Promise<Settings> {
  return delay(state.settings);
}

export async function updateSettings(patch: Partial<Settings>): Promise<Settings> {
  state.settings = { ...state.settings, ...patch };
  return delay(state.settings);
}

// ============= DASHBOARD =============
export async function getDashboardKpis(): Promise<DashboardKpis> {
  const osAbertas = state.serviceOrders.filter((o) => ['orcamento', 'aprovada', 'andamento', 'pecas', 'retirada'].includes(o.status)).length;
  const osAndamento = state.serviceOrders.filter((o) => o.status === 'andamento').length;
  const osAguardandoPecas = state.serviceOrders.filter((o) => o.status === 'pecas').length;
  const today = new Date().toDateString();
  const osConcluidasHoje = state.serviceOrders.filter((o) => o.completedAt && new Date(o.completedAt).toDateString() === today).length;

  const startMonth = new Date();
  startMonth.setDate(1); startMonth.setHours(0, 0, 0, 0);
  const faturamentoMes = state.finance
    .filter((f) => f.type === 'entrada' && new Date(f.date) >= startMonth)
    .reduce((a, b) => a + b.amount, 0);
  const faturamentoDia = state.finance
    .filter((f) => f.type === 'entrada' && new Date(f.date).toDateString() === today)
    .reduce((a, b) => a + b.amount, 0);

  const saidasMes = state.finance
    .filter((f) => f.type === 'saida' && new Date(f.date) >= startMonth)
    .reduce((a, b) => a + b.amount, 0);
  const margemMedia = faturamentoMes > 0 ? (faturamentoMes - saidasMes) / faturamentoMes : 0;

  const entradasCount = state.finance.filter((f) => f.type === 'entrada' && new Date(f.date) >= startMonth).length;
  const ticketMedio = entradasCount > 0 ? faturamentoMes / entradasCount : 0;

  const agendamentosHoje = state.agenda.filter((a) => new Date(a.start).toDateString() === today).length;
  const alertasEstoque = state.stock.filter((s) => s.quantity < s.minQuantity).length;

  // Variacao vs ontem
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  const fatOntem = state.finance
    .filter((f) => f.type === 'entrada' && new Date(f.date).toDateString() === yesterday.toDateString())
    .reduce((a, b) => a + b.amount, 0);
  const variacaoFaturamento = fatOntem > 0 ? (faturamentoDia - fatOntem) / fatOntem : 0;

  return delay({
    osAbertas,
    osAndamento,
    osAguardandoPecas,
    osConcluidasHoje,
    faturamentoDia,
    faturamentoMes,
    ticketMedio,
    margemMedia,
    agendamentosHoje,
    alertasEstoque,
    variacaoFaturamento,
  });
}
