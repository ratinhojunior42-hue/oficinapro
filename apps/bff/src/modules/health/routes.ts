import type { FastifyInstance } from 'fastify';
import { db } from '../../db/kysely.js';

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get('/health', {
    schema: {
      tags: ['health'],
      response: {
        200: {
          type: 'object',
          properties: {
            status: { type: 'string' },
            service: { type: 'string' },
            uptime_seconds: { type: 'number' },
            database: { type: 'string' },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  }, async () => {
    let dbStatus = 'ok';
    try {
      await db.selectFrom('oficinas').select('id').limit(1).execute();
    } catch (err) {
      dbStatus = `erro: ${(err as Error).message}`;
    }

    return {
      status: dbStatus === 'ok' ? 'ok' : 'degraded',
      service: 'oficinapro-bff',
      uptime_seconds: process.uptime(),
      database: dbStatus,
      timestamp: new Date().toISOString(),
    };
  });
}
