import { spawnSync } from 'node:child_process';
import pg from 'pg';

const connectionString = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is required');

const client = new pg.Client({ connectionString });
await client.connect();
try {
  const { rows } = await client.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public'");
  if (rows.length > 0 && !rows.some(({ tablename }) => tablename === '_prisma_migrations')) {
    throw new Error('Database has existing tables without Prisma migration history');
  }
} finally {
  await client.end();
}

const result = spawnSync('npx', ['prisma', 'migrate', 'deploy', '--config', 'prisma7.config.ts'], {
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: connectionString },
});
if (result.status !== 0) process.exit(result.status ?? 1);
