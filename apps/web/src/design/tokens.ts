/**
 * Design tokens do OficinaPRO
 *
 * Regra tipografica (6.4 do spec - NAO NEGOCIAVEL):
 * - Syne: APENAS titulos de pagina e valores grandes/KPIs
 * - DM Sans: TODO o resto (corpo, labels, formularios, tabelas)
 *
 * Use os componentes <PageTitle> e <KpiValue> para forcar Syne.
 * Nao misture as duas fontes fora desse padrao.
 */

export const colors = {
  accent: '#F2811D',
  accentHover: '#D86C0F',
  accentLight: '#F89A47',
  background: {
    light: '#F7F5F2',
    dark: '#0B0F17',
  },
  surface: {
    light: '#FFFFFF',
    dark: '#111827',
  },
  border: {
    light: '#E4E1DC',
    dark: '#1F2937',
  },
  text: {
    light: '#0B0F17',
    dark: '#F4F4F5',
  },
  muted: {
    light: '#6B7280',
    dark: '#9CA3AF',
  },
  status: {
    orcamento: '#D4A017',
    aprovada: '#3B82F6',
    andamento: '#0EA5E9',
    pecas: '#F97316',
    retirada: '#EAB308',
    concluida: '#16A34A',
    cancelada: '#EF4444',
  },
} as const;

export const osStatusLabels = {
  orcamento: 'Orcamento',
  aprovada: 'Aprovada',
  andamento: 'Em andamento',
  pecas: 'Aguardando pecas',
  retirada: 'Aguardando retirada',
  concluida: 'Concluida',
  cancelada: 'Cancelada',
} as const;

export const spacing = {
  xs: '0.25rem',
  sm: '0.5rem',
  md: '1rem',
  lg: '1.5rem',
  xl: '2rem',
  '2xl': '3rem',
} as const;

export const radii = {
  sm: '4px',
  md: '6px',
  lg: '10px',
  xl: '16px',
} as const;

export const typography = {
  /** Syne - titulos de pagina e valores grandes */
  display: {
    family: 'Syne, sans-serif',
    weights: {
      semibold: 600,
      bold: 700,
      extrabold: 800,
    },
  },
  /** DM Sans - corpo, labels, formularios, tabelas */
  body: {
    family: '"DM Sans", sans-serif',
    weights: {
      regular: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
  },
  /** Monospace - para placas, codigos de versao, etc. */
  mono: {
    family: '"JetBrains Mono", ui-monospace, monospace',
    weights: {
      regular: 400,
      medium: 500,
    },
  },
} as const;

export type DesignTokens = {
  colors: typeof colors;
  spacing: typeof spacing;
  radii: typeof radii;
  typography: typeof typography;
  osStatusLabels: typeof osStatusLabels;
};

export const tokens: DesignTokens = {
  colors,
  spacing,
  radii,
  typography,
  osStatusLabels,
};
