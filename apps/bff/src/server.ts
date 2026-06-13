/**
 * Entry point do servidor.
 */
import { buildApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { closeDb } from './db/kysely.js';

async function main() {
  const app = await buildApp();

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Encerrando servidor…');
    try {
      await app.close();
      await closeDb();
    } catch (err) {
      logger.error({ err }, 'Erro no shutdown');
    } finally {
      process.exit(0);
    }
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));

  try {
    await app.listen({ host: env.BFF_HOST, port: env.BFF_PORT });
  } catch (err) {
    logger.fatal({ err }, 'Falha ao subir o servidor');
    process.exit(1);
  }
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Erro fatal na inicialização:', err);
  process.exit(1);
});
