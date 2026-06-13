/**
 * @oficinapro/shared-types
 * ----------------------------------------------------------------------------
 * Single source of truth para os tipos de domínio do OficinaPRO.
 *
 * Padrão: cada schema é um Zod schema; o tipo TypeScript é inferido com
 * `z.infer<typeof schema>`. Isso garante validação em runtime (BFF) e
 * tipagem estática (front + BFF) vindas da mesma definição.
 * ----------------------------------------------------------------------------
 */

export * from './ids.js';
export * from './users.js';
export * from './clientes-veiculos.js';
export * from './pecas.js';
export * from './ordem-servico.js';
export * from './orcamento.js';
export * from './financeiro.js';
export * from './agendamento.js';
