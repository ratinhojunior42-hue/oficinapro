/**
 * Agente de Cobrança (MecânicoOS — seção 7.6).
 *
 * Identifica:
 *  - OS concluídas há mais de N dias sem pagamento
 *  - Orçamentos aprovados há mais de N dias sem OS criada
 *  - Lançamentos financeiros pendentes vencidos
 *
 * Sugere ações (na fila de aprovação):
 *  - Enviar lembrete via WhatsApp
 *  - Marcar cliente como inadimplente
 *  - Aplicar desconto (sempre com aprovação)
 */
import { db } from '../../../db/kysely.js';
import { sql } from 'kysely';

type Agente = 'agente_conflitos' | 'agente_cobranca' | 'agente_orcamentos' | 'agente_estoque';

const DIAS_PAGAMENTO_PENDENTE = 7;
const DIAS_ORCAMENTO_PARADO = 3;

export const agenteCobrancaService = {
  /**
   * Detecta OSs concluídas sem pagamento registrado.
   */
  async detectarInadimplencia(oficinaId: string): Promise<Array<{ osId: string; diasAtraso: number }>> {
    const limite = new Date(Date.now() - DIAS_PAGAMENTO_PENDENTE * 86_400_000);
    const rows = await db
      .selectFrom('ordens_servico')
      .selectAll()
      .where('oficina_id', '=', oficinaId)
      .where('status', '=', 'concluida')
      .where('data_conclusao', '<', limite)
      .execute();

    const resultado: Array<{ osId: string; diasAtraso: number }> = [];
    for (const os of rows) {
      const pagamento = await db
        .selectFrom('financeiro_lancamentos')
        .selectAll()
        .where('os_id', '=', os.id)
        .where('tipo', '=', 'entrada')
        .executeTakeFirst();
      if (!pagamento && os.data_conclusao) {
        const dias = Math.floor((Date.now() - new Date(os.data_conclusao).getTime()) / 86_400_000);
        resultado.push({ osId: os.id, diasAtraso: dias });
      }
    }
    return resultado;
  },

  /**
   * Enfileira sugestões de cobrança (sempre com aprovação humana).
   */
  async enfileirarSugestoes(
    oficinaId: string,
    itens: Array<{ osId: string; diasAtraso: number }>,
  ): Promise<number> {
    let count = 0;
    for (const item of itens) {
      const ja = await db
        .selectFrom('approval_queue')
        .selectAll()
        .where('oficina_id', '=', oficinaId)
        .where('agente', '=', 'agente_cobranca')
        .where(sql`payload->>'osId'`, '=', item.osId)
        .where('status', '=', 'pendente')
        .executeTakeFirst();
      if (ja) continue;

      const severidade = item.diasAtraso > 30 ? 'alta' : item.diasAtraso > 14 ? 'media' : 'baixa';
      const acao = item.diasAtraso > 30 ? 'marcar_inadimplente' : 'enviar_lembrete';

      await db
        .insertInto('approval_queue')
        .values({
          oficina_id: oficinaId,
          agente: 'agente_cobranca' satisfies Agente,
          acao,
          payload: JSON.stringify({
            osId: item.osId,
            diasAtraso: item.diasAtraso,
            severidade,
            sugestao: { acao, payload: { osId: item.osId } },
          }),
          status: 'pendente',
        })
        .execute();

      await db
        .insertInto('agent_executions_log')
        .values({
          oficina_id: oficinaId,
          agente: 'agente_cobranca' satisfies Agente,
          acao,
          dados: JSON.stringify(item),
          resultado: 'enfileirado',
        })
        .execute();

      count++;
    }
    return count;
  },

  /**
   * Detecta orçamentos aprovados que não viraram OS em N dias.
   */
  async detectarOrcamentosParados(oficinaId: string): Promise<Array<{ orcamentoId: string; diasAguardando: number }>> {
    const limite = new Date(Date.now() - DIAS_ORCAMENTO_PARADO * 86_400_000);
    const rows = await db
      .selectFrom('orcamentos')
      .selectAll()
      .where('oficina_id', '=', oficinaId)
      .where('status', '=', 'aprovado')
      .where('updated_at', '<', limite)
      .execute();

    const resultado: Array<{ orcamentoId: string; diasAguardando: number }> = [];
    for (const orc of rows) {
      const os = await db
        .selectFrom('ordens_servico')
        .selectAll()
        .where('id', '=', orc.os_id)
        .executeTakeFirst();
      if (os && os.status === 'orcamento') {
        const dias = Math.floor((Date.now() - new Date(orc.updated_at).getTime()) / 86_400_000);
        resultado.push({ orcamentoId: orc.id, diasAguardando: dias });
      }
    }
    return resultado;
  },

  /**
   * Roda todas as detecções e enfileira sugestões.
   * Retorna totais para logs/relatórios.
   */
  async executarCiclo(oficinaId: string): Promise<{ cobrancas: number; orcamentosParados: number }> {
    const inadimplentes = await this.detectarInadimplencia(oficinaId);
    const orcParados = await this.detectarOrcamentosParados(oficinaId);

    const cobrancas = await this.enfileirarSugestoes(oficinaId, inadimplentes);
    // Orçamentos parados geram sugestões de notificar cliente
    for (const op of orcParados) {
      const ja = await db
        .selectFrom('approval_queue')
        .selectAll()
        .where('oficina_id', '=', oficinaId)
        .where('agente', '=', 'agente_cobranca')
        .where(sql`payload->>'orcamentoId'`, '=', op.orcamentoId)
        .where('status', '=', 'pendente')
        .executeTakeFirst();
      if (ja) continue;
      await db
        .insertInto('approval_queue')
        .values({
          oficina_id: oficinaId,
          agente: 'agente_cobranca',
          acao: 'notificar_cliente',
          payload: JSON.stringify({
            orcamentoId: op.orcamentoId,
            diasAguardando: op.diasAguardando,
            sugestao: { acao: 'notificar_cliente', payload: { orcamentoId: op.orcamentoId } },
          }),
          status: 'pendente',
        })
        .execute();
    }
    return { cobrancas, orcamentosParados: orcParados.length };
  },
};
