import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const schema = `migration_${randomUUID().replaceAll('-', '')}`;
const userId = '20000000-0000-4000-8000-000000000001';
const movieId = '00000000-0000-4000-8000-000000000001';
const migration = (name: string) =>
  readFileSync(`prisma/migrations/${name}/migration.sql`, 'utf8');
let client: Client;

describe('digital rental migration', () => {
  beforeAll(async () => {
    client = new Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    await client.query(`CREATE SCHEMA "${schema}"`);
    await client.query(`SET search_path TO "${schema}"`);
    await client.query('CREATE TABLE "users" ("id" UUID PRIMARY KEY)');
    await client.query(migration('20261203210000_create_movies_and_payments'));
    await client.query(migration('20261204100000_payment_pix'));
    await client.query('INSERT INTO "users" (id) VALUES ($1)', [userId]);
    for (const [index, status] of ['PENDING', 'PAID', 'FAILED'].entries()) {
      const id = `10000000-0000-4000-8000-00000000000${index + 1}`;
      await client.query(
        `INSERT INTO "Payment" (id, "movieId", "userId", "amountCents", status, "gatewayTradeNo", "startsAt", "endsAt") VALUES ($1,$2,$3,1200,$4,$5,$6,$7)`,
        [
          id,
          movieId,
          userId,
          status,
          `gateway_${index}`,
          status === 'PAID' ? new Date('2026-12-01T00:00:00Z') : null,
          status === 'PAID' ? new Date('2026-12-04T00:00:00Z') : null,
        ],
      );
    }
    await client.query(migration('20261204120000_digital_rentals'));
  });

  afterAll(async () => {
    await client.query(`DROP SCHEMA "${schema}" CASCADE`);
    await client.end();
  });

  it('preserves references, ownership, status and historical rental dates', async () => {
    const { rows } = await client.query(
      `SELECT p.id, p.status, p."amountCents", p."gatewayTradeNo", r."movieId", r."userId", r."startsAt", r."endsAt" FROM "Payment" p JOIN "Rental" r ON r.id = p."rentalId" ORDER BY p.id`,
    );
    expect(rows).toHaveLength(3);
    for (const [index, row] of rows.entries()) {
      expect(row).toMatchObject({
        id: `10000000-0000-4000-8000-00000000000${index + 1}`,
        status: ['PENDING', 'PAID', 'FAILED'][index],
        amountCents: 1200,
        gatewayTradeNo: `gateway_${index}`,
        movieId,
        userId,
      });
      expect(row.startsAt).toEqual(
        index === 1 ? new Date('2026-12-01T00:00:00Z') : null,
      );
      expect(row.endsAt).toEqual(
        index === 1 ? new Date('2026-12-04T00:00:00Z') : null,
      );
    }
  });
});
