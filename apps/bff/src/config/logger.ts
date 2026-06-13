/**
 * Logger centralizado (Pino). Em dev, embute pino-pretty.
 * Logs estruturados em JSON em produção para ingestão.
 */
import pino from 'pino';
import { env } from './env.js';

export const logger = pino({
  level: env.BFF_LOG_LEVEL,
  base: { service: 'oficinapro-bff', env: env.NODE_ENV },
  timestamp: pino.stdTimeFunctions.isoTime,
  ...(env.NODE_ENV === 'development'
    ? {
        transport: {
          target: 'pino-pretty',
          options: { translateTime: 'HH:MM:ss', colorize: true, ignore: 'pid,hostname' },
        },
      }
    : {}),
});
