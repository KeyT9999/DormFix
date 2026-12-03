import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createApp } from './app.js';
import { validateEnv } from './lib/env.js';
import { logger } from './lib/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = validateEnv();
const app = createApp();

app.listen(env.port, () => {
  logger.info(
    { port: env.port, allowedOrigins: env.clientOrigins },
    'DormFix server listening',
  );
});
