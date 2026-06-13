/**
 * Cliente Evolution API para envio de mensagens WhatsApp.
 *
 * Doc: https://doc.evolution-api.com/v2/api-reference/message/send-text
 *
 * A integração é opcional — se EVOLUTION_* não estiver configurado, as
 * funções viram no-op logando apenas. Isso permite rodar o BFF sem
 * Evolution em dev/test.
 */
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export interface SendTextMessage {
  number: string;
  text: string;
  /** Delay em milissegundos antes de enviar (simula digitação) */
  delay?: number;
}

export class EvolutionClient {
  private readonly enabled: boolean;
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly instance: string;

  constructor() {
    this.baseUrl = env.EVOLUTION_API_URL ?? '';
    this.apiKey = env.EVOLUTION_API_KEY ?? '';
    this.instance = env.EVOLUTION_INSTANCE ?? '';
    this.enabled = Boolean(this.baseUrl && this.apiKey && this.instance);
    if (!this.enabled) {
      logger.warn('Evolution API não configurada — chamadas serão log-only');
    }
  }

  /**
   * Envia mensagem de texto. Retorna true se enviou (ou se for log-only).
   */
  async sendText(msg: SendTextMessage): Promise<{ ok: true; id?: string; mock: boolean }> {
    if (!this.enabled) {
      logger.info({ number: msg.number, text: msg.text.slice(0, 80) }, '[evolution:mock] mensagem não enviada');
      return { ok: true, mock: true };
    }
    const url = `${this.baseUrl}/message/sendText/${this.instance}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: this.apiKey,
      },
      body: JSON.stringify({
        number: msg.number,
        text: msg.text,
        delay: msg.delay ?? 0,
      }),
    });
    if (!response.ok) {
      const body = await response.text();
      throw new Error(`Evolution API error ${response.status}: ${body}`);
    }
    const data = (await response.json()) as { key?: { id?: string } };
    return { ok: true, id: data?.key?.id, mock: false };
  }

  isEnabled(): boolean {
    return this.enabled;
  }
}

export const evolution = new EvolutionClient();
