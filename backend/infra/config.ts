import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export type StageConfig = {
  environment: 'demo' | 'prod';
  domainPrefix: string;
  awsAccountId?: string;
  dbMultiAz: boolean;
  backupDays: number;
  deletionProtection: boolean;
  logRetentionDays: number;
  demoBanner: boolean;
  alertsFromEmail: string;
  /** Optional stage-specific database host, used to repoint demo Lambdas to a recovered database. */
  databaseHostOverride?: string;
  googleClientId?: string;
  googleClientSecret?: string;
  microsoftClientId?: string;
  microsoftClientSecret?: string;
  microsoftTenantId?: string;
  appleClientId?: string;
  appleTeamId?: string;
  appleKeyId?: string;
  applePrivateKey?: string;
  callbackUrls: string[];
  logoutUrls: string[];
  whatsappSecretArn?: string;
  mpesaWebhookSecret?: string;
  /** Creates the regional WAF WebACL. Also set wafAttachToApi when the region supports HTTP API association. */
  enableWaf?: boolean;
  wafAttachToApi?: boolean;
  stripeSecretKey?: string;
  stripeWebhookSecret?: string;
  /** Maps plan codes to Stripe price ids, e.g. { "ACCOUNTANT_PRO": "price_..." }. */
  stripePrices?: Record<string, string>;
  /** Enables the idempotent demo bootstrap custom resource (never set in prod). */
  demoSeed?: { email: string; cognitoSub: string; displayName?: string };
};

const REQUIRED_FIELDS = ['environment', 'domainPrefix', 'dbMultiAz', 'backupDays', 'deletionProtection', 'logRetentionDays', 'demoBanner', 'alertsFromEmail'] as const;

export function loadConfig(stage: string): StageConfig {
  if (stage !== 'demo' && stage !== 'prod') throw new Error(`Unknown stage '${stage}'. Use 'demo' or 'prod'.`);
  const raw = JSON.parse(readFileSync(join(__dirname, '..', 'config', `${stage}.json`), 'utf8')) as StageConfig;
  for (const field of REQUIRED_FIELDS) {
    if (raw[field] === undefined) throw new Error(`config/${stage}.json is missing required field '${field}'.`);
  }
  if (raw.environment !== stage) throw new Error(`config/${stage}.json declares environment '${raw.environment}', expected '${stage}'.`);
  return raw;
}
