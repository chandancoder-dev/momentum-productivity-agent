import app from './app.js';
import { env } from './config/env.js';
import { closeDatabase, connectDatabase } from './db/connection.js';

const server = await (async () => {
  try {
    await connectDatabase();
  } catch {
    console.warn('MongoDB is unavailable at startup; database-backed requests will retry on demand.');
  }
  return app.listen(env.port, () => {
    console.log(`Momentum API listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });
})();

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Received ${signal}; shutting down Momentum API.`);

  const forceExitTimer = setTimeout(() => {
    console.error('Graceful shutdown timed out.');
    process.exit(1);
  }, 10000);
  forceExitTimer.unref?.();

  try {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    await closeDatabase();
    clearTimeout(forceExitTimer);
    process.exitCode = 0;
  } catch {
    console.error('Graceful shutdown failed.');
    process.exitCode = 1;
  }
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
