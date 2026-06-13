/**
 * Agente de Estoque/Reposição (MecânicoOS — seção 7.6).
 *
 * Analisa histórico de uso (últimos N dias) e sugere compra de peças
 * baseado em:
 *  - Consumo médio diário
 *  - Estoque atual vs mínimo
 *  - Lead time típico do fornecedor
 *
 * Sugestões vão pra approval_queue (human-in-the-loop).
 */
import { db } from '../../../db/kysely.js';
import { sql } from 'kysely';

const JANELA_DIAS = 30;
const DIAS_LEAD_TIME = 7;

export const agenteEstoqueService = {
  /**
   * Detecta peças com risco de ruptura ou abaixo do mínimo.
   */
  async detectarReposicoes(oficinaId: string): Promise<Array<{
    pecaId: string;
    descricao: string;
    quantidadeAtual: number;
    estoqueMinimo: number;
    consumoMedioDiario: number;
    diasAteRuptura: number | null;
    quantidadeSugerida: number;
  }>> {
    const pecas = await db
      .selectFrom('pecas')
      .selectAll()
      .where('oficina_id', '=', oficinaId)
      .execute();

    const sugestoes: Array<{
      pecaId: string;
      descricao: string;
      quantidadeAtual: number;
      estoqueMinimo: number;
      consumoMedioDiario: number;
      diasAteRuptura: number | null;
      quantidadeSugerida: number;
    }> = [];

    const limite = new Date(Date.now() - JANELA_DIAS * 86_400_000);

    for (const p of pecas) {
      // Calcula consumo: soma de itens de OS concluídas no período
      const consumoRow = await db
        .selectFrom('os_itens')
        .innerJoin('ordens_servico', 'ordens_servico.id', 'os_itens.os_id')
        .select((eb) => eb.fn.sum<number>('os_itens.quantidade').as('total'))
        .where('os_itens.peca_id', '=', p.id)
        .where('ordens_servico.oficina_id', '=', oficinaId)
        .where('ordens_servico.status', '=', 'concluida')
        .where('ordens_servico.data_conclusao', '>=', limite)
        .executeTakeFirst();

      const consumoTotal = Number(consumoRow?.total ?? 0);
      const consumoMedioDiario = consumoTotal / JANELA_DIAS;

      // Estoque atual já é a coluna `quantidade` (após reservas)
      const quantidadeAtual = Number(p.quantidade);
      const estoqueMinimo = Number(p.estoque_minimo);

      const abaixoDoMinimo = quantidadeAtual < estoqueMinimo;
      const diasAteRuptura =
        consumoMedioDiario > 0 ? Math.floor(quantidadeAtual / consumoMedioDiario) : null;
      const rupturaProxima = diasAteRuptura !== null && diasAteRuptura < DIAS_LEAD_TIME;

      if (abaixoDoMinimo || rupturaProxima) {
        // Sugere comprar o suficiente para 60 dias + margem
        const quantidadeSugerida = Math.max(
          Math.ceil(consumoMedioDiario * 60) - quantidadeAtual,
          estoqueMinimo * 2 - quantidadeAtual,
          1,
        );
        sugestoes.push({
          pecaId: p.id,
          descricao: p.descricao,
          quantidadeAtual,
          estoqueMinimo,
          consumoMedioDiario: Math.round(consumoMedioDiario * 100) / 100,
          diasAteRuptura,
          quantidadeSugerida,
        });
      }
    }

    return sugestoes;
  },

  /**
   * Enfileira sugestões de compra.
   */
  async enfileirarSugestoes(
    oficinaId: string,
    sugestoes: Array<{ pecaId: string; quantidadeSugerida: number }>,
  ): Promise<number> {
    let count = 0;
    for (const s of sugestoes) {
      const ja = await db
        .selectFrom('approval_queue')
        .selectAll()
        .where('oficina_id', '=', oficinaId)
        .where('agente', '=', 'agente_estoque')
        .where('status', '=', 'pendente')
        .where(sql`payload->>'pecaId'`, '=', s.pecaId)
        .executeTakeFirst();
      if (ja) continue;

      await db
        .insertInto('approval_queue')
        .values({
          oficina_id: oficinaId,
          agente: 'agente_estoque',
          acao: 'comprar_pecas',
          payload: JSON.stringify({
            pecaId: s.pecaId,
            quantidadeSugerida: s.quantidadeSugerida,
            sugestao: {
              acao: 'comprar_pecas',
              payload: { pecaId: s.pecaId, quantidade: s.quantidadeSugerida },
            },
          }),
          status: 'pendente',
        })
        .execute();

      await db
        .insertInto('agent_executions_log')
        .values({
          oficina_id: oficinaId,
          agente: 'agente_estoque',
          acao: 'sugerir_reposicao',
          dados: JSON.stringify(s),
          resultado: 'enfileirado',
        })
        .execute();

      count++;
    }
    return count;
  },

  /**
   * Scan completo (detecta + enfileira).
   */
  async executarScan(oficinaId: string): Promise<{ detectadas: number; enfileiradas: number }> {
    const detectadas = await this.detectarReposicoes(oficinaId);
    const enfileiradas = await this.enfileirarSugestoes(
      oficinaId,
      detectadas.map((d: { pecaId: string; quantidadeSugerida: number }) => ({
        pecaId: d.pecaId,
        quantidadeSugerida: d.quantidadeSugerida,
      })),
    );
    return { detectadas: detectadas.length, enfileiradas };
  },
};
