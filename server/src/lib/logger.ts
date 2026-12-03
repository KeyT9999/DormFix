import pino from 'pino';

export const logger = pino({
  level:
    process.env.LOG_LEVEL ??
    (process.env.NODE_ENV === 'test' ? 'silent' : 'info'),
  redact: {
    paths: ['req.headers.authorization', '*.password', '*.passwordHash'],
    censor: '[REDACTED]',
  },
  base: { service: 'dormfix-server' },
});
