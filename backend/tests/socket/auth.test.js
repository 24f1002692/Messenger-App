// Only checks WHO may connect. Messaging is not tested here because it will change.
import { describe, it, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { WebSocket } from 'ws';
import { startServer, resetDb } from '../helpers/helper1.js';
import { getPrismaClient } from '../../src/lib/prisma.js';

describe('WebSocket authentication', () => {
    let app;

    // resolves to { socket } when accepted, or { status } when refused
    const connect = (cookie, { path = '/ws', origin } = {}) => new Promise((resolve, reject) => {
        const socket = new WebSocket(app.wsUrl + path, { headers: cookie ? { Cookie: cookie } : {}, origin });
        socket.on('open', () => resolve({ socket }));
        socket.on('unexpected-response', (req, res) => { resolve({ status: res.statusCode }); req.destroy(); });
        socket.on('error', reject);
    });

    before(async () => { app = await startServer(); });
    beforeEach(resetDb);
    after(async () => { await resetDb(); await app.close(); });

    it('accepts a signed-in user', async () => {
        const { cookie } = await app.createSignedInUser();
        const { socket } = await connect(cookie);
        assert.ok(socket);
        socket.close();
    });

    it('refuses a connection without a cookie', async () => {
        assert.equal((await connect()).status, 401);
    });

    it('refuses a made-up token', async () => {
        assert.equal((await connect('access_token=junk')).status, 401);
    });

    it('refuses a token after signout', async () => {
        const { cookie } = await app.createSignedInUser();
        await app.request('POST', '/api/auth/signout', { cookie });
        assert.equal((await connect(cookie)).status, 401);
    });

    it('refuses an expired session', async () => {
        const { cookie } = await app.createSignedInUser();
        await getPrismaClient().session.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
        assert.equal((await connect(cookie)).status, 401);
    });

    it('refuses an unknown origin', async () => {
        const { cookie } = await app.createSignedInUser();
        assert.equal((await connect(cookie, { origin: 'http://evil.com' })).status, 403);
    });

    it('refuses a path other than /ws', async () => {
        const { cookie } = await app.createSignedInUser();
        assert.equal((await connect(cookie, { path: '/other' })).status, 400);
    });

    it('closes the open socket on signout', async () => {
        const { cookie } = await app.createSignedInUser();
        const { socket } = await connect(cookie);
        const closed = once(socket, 'close');
        await app.request('POST', '/api/auth/signout', { cookie });
        const [code] = await closed;
        assert.equal(code, 4401);
    });
});