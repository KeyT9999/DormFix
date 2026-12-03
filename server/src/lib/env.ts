export interface ServerEnv {
  port: number;
  databaseUrl: string;
  authSecret: string;
  clientOrigins: string[];
}

export function validateEnv(
  source: NodeJS.ProcessEnv = process.env,
): ServerEnv {
  const missing: string[] = [];

  const databaseUrl = source.DATABASE_URL?.trim();
  if (!databaseUrl) {
    missing.push('DATABASE_URL');
  }

  const authSecret = source.AUTH_SECRET?.trim();
  if (!authSecret || authSecret.length < 16) {
    missing.push('AUTH_SECRET (must be at least 16 characters)');
  }

  const rawPort = source.PORT?.trim() || '3000';
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    missing.push('PORT (must be a valid TCP port 1-65535)');
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing or invalid required environment variables: ${missing.join(', ')}. Copy .env.example to server/.env or configure them in your hosting dashboard.`,
    );
  }

  const rawOrigins = source.CLIENT_ORIGIN?.trim() || 'http://localhost:5173';
  const clientOrigins = rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    port,
    databaseUrl: databaseUrl!,
    authSecret: authSecret!,
    clientOrigins,
  };
}
