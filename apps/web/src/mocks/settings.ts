import type { Settings } from '@/types/domain';

export const seedSettings: Settings = {
  oficina: {
    name: 'OficinaPRO - Sao Paulo',
    cnpj: '11.222.333/0001-44',
    phone: '(11) 4002-8922',
    address: 'Av. Brigadeiro Faria Lima, 3000 - Sao Paulo/SP',
    email: 'contato@oficinapro.com.br',
  },
  integrations: {
    evolutionApiUrl: '',
    evolutionApiKey: '',
    anthropicKey: '',
  },
  business: {
    defaultWarrantyDays: 90,
    maxDiscountPercent: 15,
    validityDays: 7,
  },
  theme: { mode: 'system' },
};
