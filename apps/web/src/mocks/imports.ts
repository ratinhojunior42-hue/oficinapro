import type { ImportLogEntry } from '@/types/domain';

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

export const seedImports: ImportLogEntry[] = [
  {
    id: 'imp1', source: 'caderno', fileName: 'anotacoes_segunda.txt',
    rawText: 'Cliente: Carlos Silva, fone 11 98765-4321, Toyota Corolla prata ABC1D23, troca de oleo agendada pra quarta as 14h',
    parsedItems: [
      { type: 'cliente', label: 'Carlos Silva', success: true },
      { type: 'veiculo', label: 'Toyota Corolla ABC1D23', success: true },
      { type: 'os', label: 'Agendamento troca oleo', success: true },
    ],
    status: 'sucesso', userId: 'u1', userName: 'Roberto Almeida', createdAt: daysAgo(5), durationMs: 1230,
  },
  {
    id: 'imp2', source: 'caderno', fileName: 'caderno_quinta.txt',
    rawText: 'Fernanda - Civic preto DEF4G56 - reclamou barulho freio - pediu orcamento pastilha. Marcos Nivus GHI7J89 pediu troca oleo.',
    parsedItems: [
      { type: 'cliente', label: 'Fernanda', success: true },
      { type: 'veiculo', label: 'Civic DEF4G56', success: true },
      { type: 'os', label: 'Orcamento pastilha Civic', success: true },
      { type: 'cliente', label: 'Marcos', success: true },
      { type: 'veiculo', label: 'Nivus GHI7J89', success: true },
      { type: 'os', label: 'Troca oleo Nivus', success: true },
    ],
    status: 'sucesso', userId: 'u1', userName: 'Roberto Almeida', createdAt: daysAgo(3), durationMs: 850,
  },
  {
    id: 'imp3', source: 'csv', fileName: 'clientes_volks.csv',
    rawText: 'CSV com 12 colunas - cabecalho,name,phone,email,cpf,address',
    parsedItems: [
      { type: 'cliente', label: '3 clientes importados', success: true },
      { type: 'cliente', label: '2 registros com cpf invalido', success: false },
    ],
    status: 'parcial', userId: 'u1', userName: 'Roberto Almeida', createdAt: daysAgo(8), durationMs: 420,
  },
  {
    id: 'imp4', source: 'caderno', fileName: 'anotacao_sabado.txt',
    rawText: 'Patricia - Toro vermelha JKL0M12 - problema na suspensao, barulho ao passar lombada',
    parsedItems: [
      { type: 'cliente', label: 'Patricia', success: true },
      { type: 'veiculo', label: 'Toro JKL0M12', success: true },
      { type: 'os', label: 'Diagnostico suspensao', success: true },
    ],
    status: 'sucesso', userId: 'u1', userName: 'Roberto Almeida', createdAt: daysAgo(12), durationMs: 600,
  },
];
