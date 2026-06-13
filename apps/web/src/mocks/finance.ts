import type { FinanceEntry } from '@/types/domain';

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

export const seedFinance: FinanceEntry[] = [
  { id: 'f1', type: 'entrada', category: 'Servico', description: 'OS 000123 - Revisao Corolla', amount: 444, date: daysAgo(45), paymentMethod: 'pix', osId: 'os1', createdAt: daysAgo(45) },
  { id: 'f2', type: 'entrada', category: 'Servico', description: 'OS 000124 - Pastilhas Civic', amount: 340, date: daysAgo(30), paymentMethod: 'cartao', osId: 'os2', createdAt: daysAgo(30) },
  { id: 'f3', type: 'entrada', category: 'Servico', description: 'OS 000126 - Alinhamento', amount: 170, date: daysAgo(14), paymentMethod: 'dinheiro', osId: 'os4', createdAt: daysAgo(14) },
  { id: 'f4', type: 'entrada', category: 'Servico', description: 'OS 000128 - Revisao HB20', amount: 150, date: daysAgo(1), paymentMethod: 'pix', osId: 'os6', createdAt: daysAgo(1) },
  { id: 'f5', type: 'saida', category: 'Insumos', description: 'Compra de oleo 5W30 (24un)', amount: 780, date: daysAgo(20), paymentMethod: 'boleto', createdAt: daysAgo(20) },
  { id: 'f6', type: 'saida', category: 'Insumos', description: 'Compra de filtros (caixa mista)', amount: 420, date: daysAgo(10), paymentMethod: 'boleto', createdAt: daysAgo(10) },
  { id: 'f7', type: 'saida', category: 'Aluguel', description: 'Aluguel do galpao', amount: 2800, date: daysAgo(5), paymentMethod: 'boleto', createdAt: daysAgo(5) },
  { id: 'f8', type: 'saida', category: 'Energia', description: 'Conta de luz', amount: 480, date: daysAgo(7), paymentMethod: 'boleto', createdAt: daysAgo(7) },
  { id: 'f9', type: 'saida', category: 'Folha', description: 'Salario - Camila Santos', amount: 2400, date: daysAgo(3), paymentMethod: 'pix', createdAt: daysAgo(3) },
  { id: 'f10', type: 'saida', category: 'Folha', description: 'Salario - Joao Pereira', amount: 2200, date: daysAgo(3), paymentMethod: 'pix', createdAt: daysAgo(3) },
  { id: 'f11', type: 'entrada', category: 'Servico', description: 'OS avulsa - troca bateria', amount: 540, date: daysAgo(12), paymentMethod: 'cartao', createdAt: daysAgo(12) },
  { id: 'f12', type: 'entrada', category: 'Servico', description: 'Manutencao frota - Veloz', amount: 1850, date: daysAgo(8), paymentMethod: 'boleto', createdAt: daysAgo(8) },
];
