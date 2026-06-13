import { z } from 'zod';
import { idSchema, isoDateSchema, nullableString } from './ids.js';

/**
 * Peça / item de estoque.
 *
 * Regras de negócio:
 * - Alertas de estoque são informativos, NUNCA bloqueantes (seção 6.6.1).
 * - Redução automática ao concluir uma OS (seção 6.7).
 * - Sugestões de reposição baseadas em consumo/estoque mínimo.
 * - Indicadores de saúde de margem por item.
 */
export const pecaSchema = z.object({
  id: idSchema,
  oficinaId: idSchema,
  /** Código interno (SKU) — único por oficina. */
  sku: z.string().min(1),
  name: z.string().min(1),
  description: nullableString,
  /** Custo de aquisição (em BRL, centavos). */
  costCents: z.number().int().nonnegative(),
  /** Preço de venda (em BRL, centavos). */
  priceCents: z.number().int().nonnegative(),
  /** Quantidade atual em estoque. */
  stockQty: z.number().int().nonnegative().default(0),
  /** Estoque mínimo — abaixo disso gera alerta informativo. */
  minStockQty: z.number().int().nonnegative().default(0),
  /** Localização física na oficina (prateleira/caixa). */
  location: nullableString,
  /** Categoria/grupo (ex.: filtros, freios, óleo). */
  category: nullableString,
  unit: z.enum(['UN', 'L', 'KG', 'M', 'PCT']).default('UN'),
  isActive: z.boolean().default(true),
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
});
export type Peca = z.infer<typeof pecaSchema>;

/** Tipo auxiliar: indicador de saúde de margem (% derivado de costCents/priceCents). */
export const margemPercentSchema = z.number().min(-100).max(1000);
export type MargemPercent = z.infer<typeof margemPercentSchema>;
