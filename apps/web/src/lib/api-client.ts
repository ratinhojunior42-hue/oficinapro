/**
 * Cliente HTTP para o BFF do OficinaPRO.
 * Em produção, leria VITE_BFF_URL. Em dev, mocka localmente.
 */
import type {
  Client,
  Vehicle,
  StockItem,
  ServiceOrder,
  Orcamento,
  AgendaEvent,
  FinanceEntry,
} from '@/types/domain';

type Cliente = Client;
type Veiculo = Vehicle;
type Peca = StockItem;
type OrdemServico = ServiceOrder;
type Agendamento = AgendaEvent;
type FinanceiroLancamento = FinanceEntry;

const BFF_URL = (import.meta as { env?: Record<string, string> }).env?.VITE_BFF_URL ?? '';
const USE_MOCK = !BFF_URL || BFF_URL === 'mock' || BFF_URL.startsWith('mock:');

export const apiConfig = {
  baseUrl: BFF_URL,
  useMock: USE_MOCK,
};

class ApiError extends Error {
  constructor(public status: number, message: string, public body?: unknown) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  if (USE_MOCK) {
    throw new ApiError(0, 'BFF em modo mock — use o cliente mock em services/api.ts');
  }
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('oficinapro.token');
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${BFF_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const errBody = await res.text();
    throw new ApiError(res.status, `${method} ${path} falhou: ${res.status}`, errBody);
  }
  return res.json() as Promise<T>;
}

// Helpers tipados
export const bff = {
  // Clientes
  clientes: {
    list: () => request<Cliente[]>('GET', '/clientes'),
    get: (id: string) => request<Cliente>(`GET`, `/clientes/${id}`),
    create: (input: Partial<Cliente>) => request<Cliente>('POST', '/clientes', input),
    update: (id: string, patch: Partial<Cliente>) =>
      request<Cliente>('PATCH', `/clientes/${id}`, patch),
    remove: (id: string) => request<{ id: string; deleted: true }>('DELETE', `/clientes/${id}`),
  },
  // Veículos
  veiculos: {
    list: () => request<Veiculo[]>('GET', '/veiculos'),
    get: (id: string) => request<Veiculo>(`GET`, `/veiculos/${id}`),
    create: (input: Partial<Veiculo>) => request<Veiculo>('POST', '/veiculos', input),
    update: (id: string, patch: Partial<Veiculo>) =>
      request<Veiculo>('PATCH', `/veiculos/${id}`, patch),
  },
  // OS
  os: {
    list: () => request<OrdemServico[]>('GET', '/os'),
    get: (id: string) => request<OrdemServico>(`GET`, `/os/${id}`),
    create: (input: Partial<OrdemServico>) => request<OrdemServico>('POST', '/os', input),
    transition: (id: string, to: string) =>
      request<OrdemServico>('PATCH', `/os/${id}/transition`, { to }),
    concluir: (id: string) => request<OrdemServico>('POST', `/os/${id}/concluir`),
  },
  // Orçamentos
  orcamentos: {
    list: () => request<Orcamento[]>('GET', '/orcamentos'),
    get: (id: string) => request<Orcamento>(`GET`, `/orcamentos/${id}`),
    criarVersao: (id: string, patch: Partial<Orcamento>) =>
      request<Orcamento>('POST', `/orcamentos/${id}/versao`, patch),
    aprovar: (id: string, code: string) =>
      request<Orcamento>('POST', `/orcamentos/${id}/aprovar`, { code }),
  },
  // Agendamentos
  agendamentos: {
    list: () => request<Agendamento[]>('GET', '/agendamentos'),
    create: (input: Partial<Agendamento>) => request<Agendamento>('POST', '/agendamentos', input),
  },
  // Estoque
  pecas: {
    list: () => request<Peca[]>('GET', '/pecas'),
    create: (input: Partial<Peca>) => request<Peca>('POST', '/pecas', input),
  },
  // Financeiro
  financeiro: {
    list: () => request<FinanceiroLancamento[]>('GET', '/financeiro/lancamentos'),
    create: (input: Partial<FinanceiroLancamento>) =>
      request<FinanceiroLancamento>('POST', '/financeiro/lancamentos', input),
  },
  // MecânicoOS
  agents: {
    approvalQueue: {
      list: (status?: 'pendente' | 'aprovado' | 'rejeitado') => {
        const q = status ? `?status=${status}` : '';
        return request<unknown[]>('GET', `/approval-queue${q}`);
      },
      decidir: (id: string, decisao: 'aprovado' | 'rejeitado') =>
        request<{ id: string; status: string }>('PATCH', `/approval-queue/${id}/decidir`, { decisao }),
    },
    conflitos: {
      scan: () => request<{ conflitosDetectados: number; sugestoesEnfileiradas: number }>(
        'POST',
        '/agents/conflitos/scan',
      ),
    },
    cobranca: {
      scan: () => request<{ cobrancas: number; orcamentosParados: number }>(
        'POST',
        '/agents/cobranca/scan',
      ),
    },
    orcamentos: {
      gerar: (texto: string, contexto?: { clienteNome?: string; veiculo?: { marca: string; modelo: string; ano: number } }) =>
        request<{ orcamento: { itens: unknown[]; totalEstimado: number; diagnostico: string } }>(
          'POST',
          '/agents/orcamentos/gerar',
          { texto, contexto },
        ),
    },
    estoque: {
      scan: () => request<{ detectadas: number; enfileiradas: number }>(
        'POST',
        '/agents/estoque/scan',
      ),
    },
  },
};
