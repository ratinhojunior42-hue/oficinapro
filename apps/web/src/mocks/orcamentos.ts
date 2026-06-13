import type { Orcamento } from '@/types/domain';

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();

export const seedOrcamentos: Orcamento[] = [
  {
    id: 'orc1', number: 'ORC-2026-0042', clientId: 'c1', vehicleId: 'v9', status: 'enviado',
    items: [
      { id: 'oci1', type: 'servico', description: 'Troca correia dentada + tensor', quantity: 1, unitPrice: 320, total: 320 },
      { id: 'oci2', type: 'peca', description: 'Correia Dentada - Ranger 2.2', quantity: 1, unitPrice: 285, total: 285, stockItemId: 's6' },
    ],
    subtotal: 605, discount: 0, paymentMethod: 'pix', total: 605,
    notes: 'Servico de 2h aproximadamente.',
    validity: daysAgo(-7),
    versions: [
      {
        version: 1, createdAt: daysAgo(2), reason: 'Versao inicial',
        items: [
          { id: 'oci1', type: 'servico', description: 'Troca correia dentada + tensor', quantity: 1, unitPrice: 320, total: 320 },
          { id: 'oci2', type: 'peca', description: 'Correia Dentada - Ranger 2.2', quantity: 1, unitPrice: 285, total: 285, stockItemId: 's6' },
        ],
        discount: 0, paymentMethod: 'pix', notes: 'Servico de 2h aproximadamente.',
      },
    ],
    approval: null, sentAt: daysAgo(2), createdAt: daysAgo(2), updatedAt: daysAgo(2),
  },
  {
    id: 'orc2', number: 'ORC-2026-0041', clientId: 'c2', vehicleId: 'v2', status: 'aprovado',
    items: [
      { id: 'oci3', type: 'servico', description: 'Revisao completa 50mil', quantity: 1, unitPrice: 280, total: 280 },
      { id: 'oci4', type: 'peca', description: 'Kit revisao 50mil Civic', quantity: 1, unitPrice: 410, total: 410 },
    ],
    subtotal: 690, discount: 69, paymentMethod: 'dinheiro', total: 621,
    notes: 'Desconto de 10% aplicado por pagamento a vista.',
    validity: daysAgo(-5),
    versions: [
      {
        version: 1, createdAt: daysAgo(7), reason: 'Versao inicial',
        items: [
          { id: 'oci3', type: 'servico', description: 'Revisao completa 50mil', quantity: 1, unitPrice: 280, total: 280 },
          { id: 'oci4', type: 'peca', description: 'Kit revisao 50mil Civic', quantity: 1, unitPrice: 410, total: 410 },
        ],
        discount: 0, paymentMethod: 'pix', notes: '',
      },
      {
        version: 2, createdAt: daysAgo(5), reason: 'Mudanca para pagamento a vista - desconto de 10%',
        items: [
          { id: 'oci3', type: 'servico', description: 'Revisao completa 50mil', quantity: 1, unitPrice: 280, total: 280 },
          { id: 'oci4', type: 'peca', description: 'Kit revisao 50mil Civic', quantity: 1, unitPrice: 410, total: 410 },
        ],
        discount: 69, paymentMethod: 'dinheiro', notes: 'Desconto de 10% aplicado por pagamento a vista.',
      },
    ],
    approval: { ip: '189.55.10.20', code: '821334', codeChannel: 'whatsapp', approvedAt: daysAgo(3) },
    sentAt: daysAgo(5), createdAt: daysAgo(7), updatedAt: daysAgo(3),
  },
  {
    id: 'orc3', number: 'ORC-2026-0040', clientId: 'c4', vehicleId: 'v4', status: 'rascunho',
    items: [
      { id: 'oci5', type: 'servico', description: 'Troca de bandeija dianteira L/E', quantity: 1, unitPrice: 380, total: 380 },
      { id: 'oci6', type: 'peca', description: 'Bandeija Toro 2022', quantity: 2, unitPrice: 480, total: 960 },
    ],
    subtotal: 1340, discount: 0, paymentMethod: 'pix', total: 1340,
    notes: '',
    validity: daysAgo(-10),
    versions: [
      {
        version: 1, createdAt: daysAgo(1), reason: 'Versao inicial',
        items: [
          { id: 'oci5', type: 'servico', description: 'Troca de bandeija dianteira L/E', quantity: 1, unitPrice: 380, total: 380 },
          { id: 'oci6', type: 'peca', description: 'Bandeija Toro 2022', quantity: 2, unitPrice: 480, total: 960 },
        ],
        discount: 0, paymentMethod: 'pix', notes: '',
      },
    ],
    approval: null, sentAt: null, createdAt: daysAgo(1), updatedAt: daysAgo(1),
  },
];
