import { readFile } from 'node:fs/promises';
import { createClient } from '@libsql/client';

const url = process.env.TURSO_URL?.trim() || process.env.TURSO_DATABASE_URL?.trim();
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url || !authToken) {
  console.error('Missing TURSO_URL or TURSO_AUTH_TOKEN.');
  console.error('Add them to .env, then run `npm run db:init` again.');
  process.exit(1);
}

const schemaPath = new URL('../db/schema.sql', import.meta.url);
const schema = await readFile(schemaPath, 'utf8');
const client = createClient({ url, authToken });

try {
  await client.executeMultiple(schema);
  console.log('✔ JSW Insulation database is ready (subscribers + estimate_requests).');
} finally {
  client.close();
}
