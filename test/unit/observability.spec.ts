import 'reflect-metadata';
import { Writable } from 'node:stream';
import express from 'express';
import pinoHttp from 'pino-http';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';

import { loggerOptions } from '../../src/logger.config.js';

describe('production request logs', () => {
  const previousEnvironment = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = previousEnvironment;
  });

  it('logs successes and failures without sensitive request data', async () => {
    process.env.NODE_ENV = 'production';
    const entries: string[] = [];
    const stream = new Writable({
      write(chunk, _encoding, callback) {
        entries.push(String(chunk));
        callback();
      },
    });
    const app = express();
    app.use(pinoHttp(loggerOptions(), stream));
    app.use(express.json());
    app.post('/test', (_req, res) => res.status(200).send('ok'));
    app.post('/failure', (_req, res) => res.status(500).send('failed'));
    const sentinel = 'sensitive-sentinel-123';

    for (const path of ['/test', '/failure']) {
      await request(app)
        .post(`${path}?secret=${sentinel}`)
        .set('Authorization', `Bearer ${sentinel}`)
        .set('Cookie', `secret=${sentinel}`)
        .set('Stripe-Signature', sentinel)
        .send({ password: sentinel, pixCode: sentinel });
    }

    expect(entries).toHaveLength(2);
    const logs = entries.map((entry) => JSON.parse(entry));
    expect(logs.map((entry) => entry.res.statusCode)).toEqual([200, 500]);
    expect(
      logs.every((entry) => entry.req.id && entry.req.method === 'POST'),
    ).toBe(true);
    expect(entries.join('')).not.toContain(sentinel);
  });
});
