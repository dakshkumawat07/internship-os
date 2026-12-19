import { assertProductionSecrets, env } from './config/env';
import { prisma } from './db/prisma';
import { ensureReferenceDataSeeded } from './db/seed-reference';
import { createApp } from './app';

async function main() {
  assertProductionSecrets();

  if (env.DATABASE_URL) {
    await ensureReferenceDataSeeded();
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`InternshipOS API listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('Failed to start InternshipOS API:', err);
  process.exit(1);
});
