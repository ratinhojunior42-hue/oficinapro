/**
 * Agente de Orçamentos (MecânicoOS — seção 7.6).
 *
 * Recebe texto livre descrevendo o problema do veículo e sugere um orçamento
 * estruturado (itens de serviço + peças estimadas).
 *
 * Estratégia de modelos (seção 7.7):
 *  - Haiku para parsing/classificação (rápido, barato)
 *  - Sonnet para geração completa (se Haiku falhar confiança)
 *
 * Sempre enfileira resultado na approval_queue (regra 7.2: human-in-the-loop).
 */
import Anthropic from '@anthropic-ai/sdk';
import { db } from '../../../db/kysely.js';
import { env } from '../../../config/env.js';
import { z } from 'zod';

const OrcamentoSugeridoSchema = z.object({
  itens: z.array(
    z.object({
      descricao: z.string().min(3),
      tipo: z.enum(['servico', 'peca']),
      quantidade: z.number().int().positive(),
      valorUnitarioEstimado: z.number().positive(),
      confianca: z.number().min(0).max(1),
    }),
  ),
  diagnostico: z.string().min(10),
  totalEstimado: z.number().positive(),
  observacoes: z.string().optional(),
  modeloUsado: z.enum(['haiku', 'sonnet']),
});

export type OrcamentoSugerido = z.infer<typeof OrcamentoSugeridoSchema>;

let client: Anthropic | null = null;
function getClient(): Anthropic | null {
  if (client) return client;
  if (!env.ANTHROPIC_API_KEY) return null;
  client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  return client;
}

const SYSTEM_PROMPT_HAIKU = `Voce é um mecanico brasileiro senior com 20 anos de experiencia.
Recebe uma descricao em texto livre do problema reportado pelo cliente e gera um orcamento estruturado.

REGRAS:
- Use precos medios de mercado brasileiro (BRL, ano 2026)
- Seja conservador nas estimativas (nao superestime)
- Peca valores unitarios realistas (oleo 1L ~ R$30-50, filtro oleo ~ R$25-40, etc)
- Diagnostico deve ser claro e tecnico
- Adicione observacoes se houver risco (peca pode nao servir, etc)
- Retorne APENAS JSON valido, sem markdown
- Use ponto como separador decimal

FORMATO DE SAIDA (JSON estrito):
{
  "diagnostico": "string descrevendo o que provavelmente esta errado",
  "itens": [
    {"descricao": "...", "tipo": "servico|peca", "quantidade": 1, "valorUnitarioEstimado": 100.0, "confianca": 0.8}
  ],
  "totalEstimado": 0,
  "observacoes": "opcional"
}`;

const SYSTEM_PROMPT_SONNET = SYSTEM_PROMPT_HAIKU + '\n\nFaca uma analise mais detalhada considerando multiplas causas possiveis.';

export const agenteOrcamentosService = {
  /**
   * Gera orçamento a partir de texto livre.
   * Se a API key não estiver configurada, retorna mock estruturado.
   */
  async gerarOrcamento(
    oficinaId: string,
    texto: string,
    contexto?: { clienteNome?: string; veiculo?: { marca?: string; modelo?: string; ano?: number } },
  ): Promise<OrcamentoSugerido> {
    const c = getClient();
    if (!c) {
      // Mock estruturado quando sem API key (dev/test)
      return gerarOrcamentoMock(texto, contexto);
    }

    // Tenta Haiku primeiro (mais barato)
    let result = await this.chamarClaude(c, 'claude-haiku-4-5', SYSTEM_PROMPT_HAIKU, texto, contexto);
    let parsed = this.parsear(result);
    if (!parsed) {
      // Fallback Sonnet se Haiku falhar
      result = await this.chamarClaude(c, 'claude-sonnet-4-5', SYSTEM_PROMPT_SONNET, texto, contexto);
      parsed = this.parsear(result);
      if (parsed) parsed.modeloUsado = 'sonnet';
    } else {
      parsed.modeloUsado = 'haiku';
    }
    if (!parsed) {
      throw new Error('Falha ao gerar orçamento: Claude retornou JSON inválido');
    }

    await this.enfileirarSugestao(oficinaId, texto, parsed);
    return parsed;
  },

  async chamarClaude(
    c: Anthropic,
    model: string,
    system: string,
    texto: string,
    contexto?: { clienteNome?: string; veiculo?: { marca?: string; modelo?: string; ano?: number } },
  ): Promise<string> {
    const ctxStr = contexto
      ? `\n\nContexto adicional:\n- Cliente: ${contexto.clienteNome ?? 'não informado'}\n- Veículo: ${contexto.veiculo ? `${contexto.veiculo.marca} ${contexto.veiculo.modelo} ${contexto.veiculo.ano}` : 'não informado'}`
      : '';
    const response = await c.messages.create({
      model,
      max_tokens: 2000,
      system,
      messages: [{ role: 'user', content: texto + ctxStr }],
    });
    const content = response.content[0];
    if (content?.type !== 'text') return '';
    return content.text;
  },

  parsear(resposta: string): OrcamentoSugerido | null {
    // Tenta extrair JSON mesmo se vier com markdown
    const match = resposta.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      const json = JSON.parse(match[0]);
      return OrcamentoSugeridoSchema.parse({ ...json, modeloUsado: 'haiku' });
    } catch {
      return null;
    }
  },

  /**
   * Enfileira o orçamento sugerido para aprovação do admin.
   */
  async enfileirarSugestao(oficinaId: string, texto: string, orcamento: OrcamentoSugerido): Promise<string> {
    const item = await db
      .insertInto('approval_queue')
      .values({
        oficina_id: oficinaId,
        agente: 'agente_orcamentos',
        acao: 'criar_orcamento',
        payload: JSON.stringify({
          textoOriginal: texto,
          orcamentoSugerido: orcamento,
        }),
        status: 'pendente',
      })
      .returningAll()
      .executeTakeFirstOrThrow();

    await db
      .insertInto('agent_executions_log')
      .values({
        oficina_id: oficinaId,
        agente: 'agente_orcamentos',
        acao: 'gerar_orcamento',
        dados: JSON.stringify({ texto, modeloUsado: orcamento.modeloUsado, totalItens: orcamento.itens.length }),
        resultado: 'enfileirado',
      })
      .execute();

    return item.id;
  },
};

function gerarOrcamentoMock(
  texto: string,
  contexto?: { clienteNome?: string; veiculo?: { marca?: string; modelo?: string; ano?: number } },
): OrcamentoSugerido {
  // Mock inteligente baseado em keywords — útil pra dev/testes
  const textoLower = texto.toLowerCase();
  const itens: OrcamentoSugerido['itens'] = [];

  if (textoLower.includes('oleo') || textoLower.includes('óleo') || textoLower.includes('trocar')) {
    itens.push({
      descricao: 'Troca de óleo do motor',
      tipo: 'servico',
      quantidade: 1,
      valorUnitarioEstimado: 80.0,
      confianca: 0.9,
    });
    itens.push({
      descricao: 'Óleo de motor sintético 5W30 (1L)',
      tipo: 'peca',
      quantidade: 4,
      valorUnitarioEstimado: 45.0,
      confianca: 0.85,
    });
    itens.push({
      descricao: 'Filtro de óleo',
      tipo: 'peca',
      quantidade: 1,
      valorUnitarioEstimado: 32.0,
      confianca: 0.9,
    });
  }
  if (textoLower.includes('freio') || textoLower.includes('pastilha')) {
    itens.push({
      descricao: 'Substituição de pastilhas de freio dianteiras',
      tipo: 'servico',
      quantidade: 1,
      valorUnitarioEstimado: 120.0,
      confianca: 0.85,
    });
    itens.push({
      descricao: 'Jogo de pastilhas de freio dianteiras',
      tipo: 'peca',
      quantidade: 1,
      valorUnitarioEstimado: 180.0,
      confianca: 0.8,
    });
  }
  if (textoLower.includes('alinhamento') || textoLower.includes('balanceamento')) {
    itens.push({
      descricao: 'Alinhamento e balanceamento',
      tipo: 'servico',
      quantidade: 1,
      valorUnitarioEstimado: 120.0,
      confianca: 0.95,
    });
  }

  if (itens.length === 0) {
    // Genérico: mão de obra de diagnóstico
    itens.push({
      descricao: 'Diagnóstico e avaliação do veículo',
      tipo: 'servico',
      quantidade: 1,
      valorUnitarioEstimado: 100.0,
      confianca: 0.5,
    });
  }

  const total = itens.reduce((acc, i) => acc + i.valorUnitarioEstimado * i.quantidade, 0);
  return {
    itens,
    diagnostico: `Com base na descrição "${texto}", os itens mais prováveis foram incluídos. Recomenda-se avaliação presencial para confirmar.${contexto?.veiculo ? ` Veículo: ${contexto.veiculo.marca} ${contexto.veiculo.modelo} ${contexto.veiculo.ano}.` : ''}`,
    totalEstimado: total,
    observacoes: 'Estimativa inicial — valores podem variar conforme diagnóstico presencial.',
    modeloUsado: 'haiku',
  };
}
