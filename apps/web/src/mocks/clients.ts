import type { Client } from '@/types/domain';

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

export const seedClients: Client[] = [
  {
    id: 'c1', name: 'Carlos Eduardo Silva', type: 'PF',
    cpfCnpj: '123.456.789-09', phone: '(11) 98765-4321', email: 'carlos.silva@email.com',
    address: 'Rua das Flores, 123 - Sao Paulo/SP',
    lgpd: { marketing: true, dataSharing: false, communications: true, consentedAt: daysAgo(120) },
    notes: 'Cliente VIP, prefere atendimento rapido.',
    createdAt: daysAgo(220),
  },
  {
    id: 'c2', name: 'Fernanda Oliveira', type: 'PF',
    cpfCnpj: '987.654.321-00', phone: '(11) 97654-3210', email: 'fernanda.o@email.com',
    address: 'Av. Paulista, 1500 - Sao Paulo/SP',
    lgpd: { marketing: false, dataSharing: false, communications: true, consentedAt: daysAgo(80) },
    notes: '',
    createdAt: daysAgo(150),
  },
  {
    id: 'c3', name: 'Marcos Antonio Souza', type: 'PF',
    cpfCnpj: '456.789.123-00', phone: '(11) 96543-2109', email: 'marcos@email.com',
    address: 'Rua Itapeva, 200 - Sao Paulo/SP',
    lgpd: { marketing: true, dataSharing: true, communications: true, consentedAt: daysAgo(60) },
    notes: 'Paga sempre em dinheiro - tem desconto.',
    createdAt: daysAgo(95),
  },
  {
    id: 'c4', name: 'Patricia Lima', type: 'PF',
    cpfCnpj: '321.654.987-00', phone: '(11) 95432-1098', email: 'patricia@email.com',
    address: 'Rua Augusta, 2500 - Sao Paulo/SP',
    lgpd: { marketing: false, dataSharing: false, communications: true, consentedAt: daysAgo(40) },
    notes: '',
    createdAt: daysAgo(75),
  },
  {
    id: 'c5', name: 'Ricardo Mendes', type: 'PF',
    cpfCnpj: '789.123.456-00', phone: '(11) 94321-0987', email: 'ricardo@email.com',
    address: 'Alameda Santos, 800 - Sao Paulo/SP',
    lgpd: { marketing: true, dataSharing: false, communications: true, consentedAt: daysAgo(30) },
    notes: '',
    createdAt: daysAgo(50),
  },
  {
    id: 'c6', name: 'Juliana Ferreira', type: 'PF',
    cpfCnpj: '234.567.890-11', phone: '(11) 93210-9876', email: 'juliana@email.com',
    address: 'Rua Oscar Freire, 1100 - Sao Paulo/SP',
    lgpd: { marketing: true, dataSharing: false, communications: true, consentedAt: daysAgo(25) },
    notes: 'Trouxe veiculo importado - cuidado com pecas.',
    createdAt: daysAgo(40),
  },
  {
    id: 'c7', name: 'Bruno Carvalho', type: 'PF',
    cpfCnpj: '345.678.901-22', phone: '(11) 92109-8765', email: 'bruno@email.com',
    address: 'Rua Haddock Lobo, 600 - Sao Paulo/SP',
    lgpd: { marketing: false, dataSharing: false, communications: false, consentedAt: null },
    notes: 'Ainda nao assinou LGPD - solicitar na proxima visita.',
    createdAt: daysAgo(15),
  },
  {
    id: 'c8', name: 'Camila Rodrigues', type: 'PF',
    cpfCnpj: '567.890.123-44', phone: '(11) 91098-7654', email: 'camila.r@email.com',
    address: 'Av. Brigadeiro Faria Lima, 3500 - Sao Paulo/SP',
    lgpd: { marketing: true, dataSharing: true, communications: true, consentedAt: daysAgo(10) },
    notes: '',
    createdAt: daysAgo(10),
  },
  {
    id: 'c9', name: 'Transportadora Veloz Ltda', type: 'PJ',
    cpfCnpj: '12.345.678/0001-90', phone: '(11) 4002-8922', email: 'contato@veloz.com.br',
    address: 'Rod. Anhanguera, km 25 - Cajamar/SP',
    lgpd: { marketing: true, dataSharing: true, communications: true, consentedAt: daysAgo(200) },
    notes: 'Frota de 12 veiculos - contrato mensal.',
    createdAt: daysAgo(200),
  },
];
