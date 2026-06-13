import type { Vehicle } from '@/types/domain';

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

export const seedVehicles: Vehicle[] = [
  {
    id: 'v1', plate: 'ABC1D23', brand: 'Toyota', model: 'Corolla XEi', year: 2022, color: 'Prata', km: 38400,
    currentOwnerId: 'c1',
    ownershipHistory: [
      { ownerId: 'c1', ownerName: 'Carlos Eduardo Silva', fromDate: daysAgo(220), toDate: null },
    ],
    serviceHistory: [
      { osId: 'os1', date: daysAgo(45), description: 'Troca de oleo e filtros', km: 35000 },
      { osId: 'os4', date: daysAgo(15), description: 'Alinhamento e balanceamento', km: 37800 },
    ],
    notes: 'Revisao em concessionaria ate 2023.',
    createdAt: daysAgo(220),
  },
  {
    id: 'v2', plate: 'DEF4G56', brand: 'Honda', model: 'Civic Touring', year: 2021, color: 'Preto', km: 52000,
    currentOwnerId: 'c2',
    ownershipHistory: [
      { ownerId: 'c2', ownerName: 'Fernanda Oliveira', fromDate: daysAgo(150), toDate: null },
    ],
    serviceHistory: [
      { osId: 'os2', date: daysAgo(30), description: 'Pastilhas de freio dianteiras', km: 51000 },
    ],
    notes: '',
    createdAt: daysAgo(150),
  },
  {
    id: 'v3', plate: 'GHI7J89', brand: 'Volkswagen', model: 'Nivus Highline', year: 2023, color: 'Branco', km: 18900,
    currentOwnerId: 'c3',
    ownershipHistory: [
      { ownerId: 'c3', ownerName: 'Marcos Antonio Souza', fromDate: daysAgo(95), toDate: null },
    ],
    serviceHistory: [
      { osId: 'os3', date: daysAgo(5), description: 'Troca de oleo', km: 18500 },
    ],
    notes: '',
    createdAt: daysAgo(95),
  },
  {
    id: 'v4', plate: 'JKL0M12', brand: 'Fiat', model: 'Toro Volcano', year: 2022, color: 'Vermelho', km: 42100,
    currentOwnerId: 'c4',
    ownershipHistory: [
      { ownerId: 'c4', ownerName: 'Patricia Lima', fromDate: daysAgo(75), toDate: null },
    ],
    serviceHistory: [],
    notes: '',
    createdAt: daysAgo(75),
  },
  {
    id: 'v5', plate: 'MNO3P45', brand: 'Hyundai', model: 'HB20 Platinum', year: 2024, color: 'Cinza', km: 8200,
    currentOwnerId: 'c5',
    ownershipHistory: [
      { ownerId: 'c5', ownerName: 'Ricardo Mendes', fromDate: daysAgo(50), toDate: null },
    ],
    serviceHistory: [],
    notes: '',
    createdAt: daysAgo(50),
  },
  {
    id: 'v6', plate: 'PQR6S78', brand: 'Jeep', model: 'Compass Limited', year: 2023, color: 'Azul', km: 24500,
    currentOwnerId: 'c6',
    ownershipHistory: [
      { ownerId: 'c6', ownerName: 'Juliana Ferreira', fromDate: daysAgo(40), toDate: null },
    ],
    serviceHistory: [],
    notes: 'Veiculo importado - manual em espanhol.',
    createdAt: daysAgo(40),
  },
  {
    id: 'v7', plate: 'STU9V01', brand: 'Renault', model: 'Kwid Zen', year: 2024, color: 'Branco', km: 4500,
    currentOwnerId: 'c7',
    ownershipHistory: [
      { ownerId: 'c7', ownerName: 'Bruno Carvalho', fromDate: daysAgo(15), toDate: null },
    ],
    serviceHistory: [],
    notes: '',
    createdAt: daysAgo(15),
  },
  {
    id: 'v8', plate: 'VWX2Y34', brand: 'Chevrolet', model: 'Tracker Premier', year: 2023, color: 'Prata', km: 15600,
    currentOwnerId: 'c8',
    ownershipHistory: [
      { ownerId: 'c8', ownerName: 'Camila Rodrigues', fromDate: daysAgo(10), toDate: null },
    ],
    serviceHistory: [],
    notes: '',
    createdAt: daysAgo(10),
  },
  // Veiculo com historico de troca de proprietario
  {
    id: 'v9', plate: 'YZA5B67', brand: 'Ford', model: 'Ranger XLS', year: 2020, color: 'Prata', km: 89500,
    currentOwnerId: 'c1',
    ownershipHistory: [
      { ownerId: 'c9', ownerName: 'Transportadora Veloz Ltda', fromDate: daysAgo(900), toDate: daysAgo(180) },
      { ownerId: 'c1', ownerName: 'Carlos Eduardo Silva', fromDate: daysAgo(180), toDate: null },
    ],
    serviceHistory: [
      { osId: 'os-h-1', date: daysAgo(700), description: 'Revisao de 80mil (anterior dono)', km: 80000 },
      { osId: 'os-h-2', date: daysAgo(400), description: 'Correia dentada (anterior dono)', km: 85000 },
    ],
    notes: 'Veiculo com historico extenso - conferir prazos de garantia.',
    createdAt: daysAgo(900),
  },
];
