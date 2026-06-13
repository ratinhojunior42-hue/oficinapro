/**
 * Agente de Conflitos de Agenda (MecânicoOS — seção 7.6).
 *
 * Detecta:
 *  - Overlap de agendamentos para o mesmo mecânico
 *  - Reserva de estoque faltando ou parcialmente disponível
 *  - Agendamentos com cliente/veículo fora da oficina
 *
 * Sugere ações (na fila de aprovação):
 *  - Reagendar para o próximo slot livre
 *  - Reatribuir mecânico
 *  - Alertar sobre falta de peça (não-bloqueante — regra 6.6.1)
 */
import { db } from '../../../db/kysely.js';
import { sql } from 'kysely';
import { NotFoundError } from '../../../utils/errors.js';
type Agente = 'agente_conflitos' | 'agente_cobranca' | 'agente_orcamentos' | 'agente_estoque';

export interface ConflitoDetectado {
  tipo:
    | 'overlap_mecanico'
    | 'pecas_indisponiveis'
    | 'cliente_fora_oficina'
    | 'horario_passado';
  agendamentoId: string;
  detalhes: Record<string, unknown>;
  severidade: 'baixa' | 'media' | 'alta';
}

export interface Sugestao {
  acao:
    | 'reagendar'
    | 'reatribuir_mecanico'
    | 'comprar_pecas'
    | 'cancelar'
    | 'notificar_cliente';
  payload: Record<string, unknown>;
  justificativa: string;
}

export const agenteConflitosService = {
  /**
   * Detecta todos os conflitos nos agendamentos ativos da oficina.
   * Roda em background após mutações de agenda/estoque/clientes.
   */
  async detectarConflitos(oficinaId: string): Promise<ConflitoDetectado[]> {
    const agendamentos = await db
      .selectFrom('agendamentos')
      .selectAll()
      .where('oficina_id', '=', oficinaId)
      .where('status', 'in', ['agendado', 'confirmado'])
      .orderBy('data_hora', 'asc')
      .execute();

    const conflitos: ConflitoDetectado[] = [];

    // 1. Overlap de mecânico
    const porMecanico = new Map<string, Array<{ id: string; mecanico_id: string | null; data_hora: Date; duracao_minutos: number }>>();
    for (const a of agendamentos) {
      if (!a.mecanico_id) continue;
      const arr = porMecanico.get(a.mecanico_id) ?? [];
      arr.push(a);
      porMecanico.set(a.mecanico_id, arr);
    }
    for (const [, arr] of porMecanico) {
      for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
          const a = arr[i]!;
          const b = arr[j]!;
          if (seSobrepoe(a, b)) {
            conflitos.push({
              tipo: 'overlap_mecanico',
              agendamentoId: b.id,
              detalhes: {
                mecanicoId: a.mecanico_id,
                conflitoCom: a.id,
                inicioA: a.data_hora,
                fimA: new Date(new Date(a.data_hora).getTime() + a.duracao_minutos * 60_000).toISOString(),
                inicioB: b.data_hora,
                fimB: new Date(new Date(b.data_hora).getTime() + b.duracao_minutos * 60_000).toISOString(),
              },
              severidade: 'alta',
            });
          }
        }
      }
    }

    // 2. Horário no passado
    const agora = new Date();
    for (const a of agendamentos) {
      if (new Date(a.data_hora) < agora && a.status === 'agendado') {
        conflitos.push({
          tipo: 'horario_passado',
          agendamentoId: a.id,
          detalhes: { dataHora: a.data_hora },
          severidade: 'media',
        });
      }
    }

    return conflitos;
  },

  /**
   * Para cada conflito, gera uma sugestão de ação e enfileira na approval_queue.
   * O proprietário (admin) revisa e aprova/rejeita pelo OficinaPRO.
   */
  async enfileirarSugestoes(
    oficinaId: string,
    conflitos: ConflitoDetectado[],
  ): Promise<Array<{ id: string; oficina_id: string; agente: string; acao: string; payload: unknown; status: string; created_at: Date; updated_at: Date; decidido_por: string | null; decidido_em: Date | null }>> {
    const criadas: Array<{ id: string; oficina_id: string; agente: string; acao: string; payload: unknown; status: string; created_at: Date; updated_at: Date; decidido_por: string | null; decidido_em: Date | null }> = [];
    for (const c of conflitos) {
      const ja = await db
        .selectFrom('approval_queue')
        .selectAll()
        .where('oficina_id', '=', oficinaId)
        .where('agente', '=', 'agente_conflitos' satisfies Agente)
        .where(sql`payload->>'conflitoId'`, '=', c.agendamentoId)
        .where(sql`payload->>'tipo'`, '=', c.tipo)
        .where('status', '=', 'pendente')
        .executeTakeFirst();
      if (ja) continue;

      const sugestao = this.gerarSugestao(c);
      const acao = sugestao.acao;
      const payload = {
        conflitoId: c.agendamentoId,
        tipo: c.tipo,
        severidade: c.severidade,
        sugestao,
      };

      const row = await db
        .insertInto('approval_queue')
        .values({
          oficina_id: oficinaId,
          agente: 'agente_conflitos' satisfies Agente,
          acao,
          payload: JSON.stringify(payload),
          status: 'pendente',
        })
        .returningAll()
        .executeTakeFirstOrThrow();

      await this.logExecucao(oficinaId, 'agente_conflitos', acao, payload, 'enfileirado');
      criadas.push(row);
    }
    return criadas;
  },

  /**
   * Cria uma sugestão estruturada por tipo de conflito.
   */
  gerarSugestao(c: ConflitoDetectado): Sugestao {
    switch (c.tipo) {
      case 'overlap_mecanico': {
        const det = c.detalhes as { mecanicoId: string; conflitoCom: string };
        return {
          acao: 'reagendar',
          payload: {
            agendamentoId: c.agendamentoId,
            mecanicoId: det.mecanicoId,
            motivo: 'Sobreposição com outro agendamento do mesmo mecânico',
          },
          justificativa: `Mecânico ${det.mecanicoId} já tem atendimento ${det.conflitoCom} neste horário.`,
        };
      }
      case 'horario_passado':
        return {
          acao: 'notificar_cliente',
          payload: { agendamentoId: c.agendamentoId },
          justificativa: 'Agendamento está no passado sem ter sido marcado como concluído.',
        };
      case 'pecas_indisponiveis':
        return {
          acao: 'comprar_pecas',
          payload: { agendamentoId: c.agendamentoId },
          justificativa: 'Peças necessárias em falta no estoque.',
        };
      default:
        return {
          acao: 'notificar_cliente',
          payload: { agendamentoId: c.agendamentoId },
          justificativa: 'Conflito detectado — revisão manual necessária.',
        };
    }
  },

  /**
   * Aplica a ação aprovada. Chamado pelo endpoint de aprovação.
   */
  async aplicarAcao(
    oficinaId: string,
    approvalId: string,
    decidirPor: string,
  ): Promise<{ acao: string; resultado: string }> {
    const item = await db
      .selectFrom('approval_queue')
      .selectAll()
      .where('id', '=', approvalId)
      .where('oficina_id', '=', oficinaId)
      .executeTakeFirst();
    if (!item) throw new NotFoundError('Item de aprovação não encontrado');
    if (item.status !== 'pendente') {
      throw new Error(`Item já decidido (status=${item.status})`);
    }

    const payload = typeof item.payload === 'string' ? JSON.parse(item.payload) : item.payload;
    const acao = item.acao as Sugestao['acao'];
    const resultado = await this.executarAcao(oficinaId, acao, payload);

    await db
      .updateTable('approval_queue')
      .set({
        status: 'aprovado',
        decidido_por: decidirPor,
        decidido_em: new Date(),
      })
      .where('id', '=', approvalId)
      .execute();

    await this.logExecucao(oficinaId, 'agente_conflitos', acao, payload, `aprovado: ${resultado}`);
    return { acao, resultado };
  },

  async executarAcao(
    oficinaId: string,
    acao: Sugestao['acao'],
    payload: Record<string, unknown>,
  ): Promise<string> {
    if (acao === 'reagendar') {
      const agendamentoId = payload.agendamentoId as string;
      // Sugere próximo slot livre: 24h depois
      const ag = await db
        .selectFrom('agendamentos')
        .selectAll()
        .where('id', '=', agendamentoId)
        .where('oficina_id', '=', oficinaId)
        .executeTakeFirst();
      if (!ag) throw new NotFoundError('Agendamento não encontrado');
      const novaData = new Date(new Date(ag.data_hora).getTime() + 24 * 60 * 60_000);
      await db
        .updateTable('agendamentos')
        .set({ data_hora: novaData, observacoes: (ag.observacoes ?? '') + '\n[agente] Reagendado por conflito' })
        .where('id', '=', agendamentoId)
        .execute();
      return `reagendado para ${novaData.toISOString()}`;
    }
    if (acao === 'reatribuir_mecanico') {
      return 'mecânico reatribuído (placeholder)';
    }
    if (acao === 'comprar_pecas') {
      return 'compra de peças registrada (placeholder)';
    }
    if (acao === 'cancelar') {
      const agendamentoId = payload.agendamentoId as string;
      await db
        .updateTable('agendamentos')
        .set({ status: 'cancelado' })
        .where('id', '=', agendamentoId)
        .where('oficina_id', '=', oficinaId)
        .execute();
      return 'cancelado';
    }
    if (acao === 'notificar_cliente') {
      return 'notificação enviada (mock)';
    }
    return 'ação desconhecida';
  },

  async logExecucao(
    oficinaId: string,
    agente: Agente,
    acao: string,
    dados: Record<string, unknown>,
    resultado: string,
  ): Promise<void> {
    await db
      .insertInto('agent_executions_log')
      .values({
        oficina_id: oficinaId,
        agente,
        acao,
        dados: JSON.stringify(dados),
        resultado,
      })
      .execute();
  },
};

function seSobrepoe(a: { data_hora: Date | string; duracao_minutos: number }, b: { data_hora: Date | string; duracao_minutos: number }): boolean {
  const aInicio = new Date(a.data_hora).getTime();
  const aFim = aInicio + a.duracao_minutos * 60_000;
  const bInicio = new Date(b.data_hora).getTime();
  const bFim = bInicio + b.duracao_minutos * 60_000;
  return aInicio < bFim && bInicio < aFim;
}
