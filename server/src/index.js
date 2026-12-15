import { createApp } from './app.js';
import { env } from './config/env.js';
import { closeDb, getDbDriver } from './db/connection.js';

const app = await createApp();

const server = app.listen(env.PORT, () => {
  console.log(
    `Learn AI API server listening on http://localhost:${env.PORT} [DB: ${getDbDriver().toUpperCase()}]`
  );
});

async function shutdown() {
  server.close(async () => {
    await closeDb();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
