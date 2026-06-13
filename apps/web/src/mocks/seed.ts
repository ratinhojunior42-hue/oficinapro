/**
 * Seed base - apenas usuarios. Demais mocks em arquivos separados.
 */
import type { User } from '@/types/domain';

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

export const seedUsers: User[] = [
  { id: 'u1', name: 'Roberto Almeida', email: 'roberto@oficinapro.com.br', role: 'admin', active: true, createdAt: daysAgo(180), avatarColor: '#F2811D' },
  { id: 'u2', name: 'Camila Santos', email: 'camila@oficinapro.com.br', role: 'operacional', active: true, createdAt: daysAgo(90), avatarColor: '#3B82F6' },
  { id: 'u3', name: 'Joao Pereira', email: 'joao@oficinapro.com.br', role: 'operacional', active: true, createdAt: daysAgo(45), avatarColor: '#10B981' },
  { id: 'u4', name: 'Mariana Costa', email: 'mariana@oficinapro.com.br', role: 'operacional', active: false, createdAt: daysAgo(20), avatarColor: '#8B5CF6' },
];

export { recomputeStock } from './_stock-helpers';
export type { User as _User, StockItem as _StockItem } from '@/types/domain';
