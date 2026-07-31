import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const currentDir = path.dirname(fileURLToPath(import.meta.url));

function required(key, fallback) {
  const value = process.env[key] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  // Where the production build of the client lives, relative to this file:
  // server/src/config -> ../../../client/dist. Overridable for other layouts.
  clientDistPath:
    process.env.CLIENT_DIST_PATH ?? path.resolve(currentDir, '../../../client/dist'),
  databaseUrl: required('DATABASE_URL'),
  jwt: {
    secret: required('JWT_SECRET'),
    expiresIn: process.env.JWT_EXPIRES_IN ?? '7d'
  },
  flutterwave: {
    publicKey: process.env.FLW_PUBLIC_KEY ?? '',
    secretKey: process.env.FLW_SECRET_KEY ?? '',
    webhookHash: process.env.FLW_WEBHOOK_HASH ?? '',
    baseUrl: process.env.FLW_BASE_URL ?? 'https://api.flutterwave.com/v3'
  },
  sendgrid: {
    apiKey: process.env.SENDGRID_API_KEY ?? '',
    fromEmail: process.env.SENDGRID_FROM_EMAIL ?? 'no-reply@bridgeforhope.org',
    fromName: process.env.SENDGRID_FROM_NAME ?? 'Bridge for Hope'
  },
  useMockIntegrations: (process.env.USE_MOCK_INTEGRATIONS ?? 'true') === 'true'
};

export const isProduction = env.nodeEnv === 'production';
