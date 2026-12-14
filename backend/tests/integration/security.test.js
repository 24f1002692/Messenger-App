import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, resetDb, validUser } from '../helpers/helper1.js';

describe('request protection', () => {
    let app;
    before(async () => { app = await startServer(); await resetDb(); });
    after(async () => { await resetDb(); await app.close(); });

    it('blocks signup from an unknown website', async () => {
        const res = await app.request('POST', '/api/auth/signup', { body: validUser, headers: { Origin: 'http://evil.com' } });
        assert.equal(res.status, 403);
    });

    it('rejects broken JSON', async () => {
        const res = await app.request('POST', '/api/auth/signin', { body: '{' });
        assert.equal(res.status, 400);
    });

    it('rejects a body over 10kb', async () => {
        const res = await app.request('POST', '/api/auth/signin', { body: { identifier: 'a'.repeat(11000) } });
        assert.equal(res.status, 413);
    });

    it('returns 404 for an unknown route', async () => {
        assert.equal((await app.request('GET', '/nope')).status, 404);
    });

    it('reports server and database health', async () => {
        assert.equal((await app.request('GET', '/health')).status, 200);
        assert.equal((await app.request('GET', '/health/db')).status, 200);
    });
});
