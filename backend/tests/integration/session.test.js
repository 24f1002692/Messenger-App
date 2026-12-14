import { describe, it, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, resetDb, validUser } from '../helpers/helper1.js';
import { getPrismaClient } from '../../src/lib/prisma.js';

describe('sessions: /me, protected routes and signout', () => {
    let app;
    const me = (cookie) => app.request('GET', '/api/auth/me', { cookie });
    const signout = (cookie) => app.request('POST', '/api/auth/signout', { cookie });
    const sessionCount = () => getPrismaClient().session.count();

    before(async () => { app = await startServer(); });
    beforeEach(resetDb);
    after(async () => { await resetDb(); await app.close(); });

    it('runs the whole flow: signup, signin, me, welcome, signout', async () => {
        assert.equal((await app.request('POST', '/api/auth/signup', { body: validUser })).status, 201);
        const signin = await app.request('POST', '/api/auth/signin', {
            body: { identifier: validUser.email, password: validUser.password },
        });
        assert.equal(signin.status, 200);
        assert.equal((await me(signin.cookie)).body.user.username, 'asha');
        const welcome = await app.request('GET', '/api/protected/welcome', { cookie: signin.cookie });
        assert.equal(welcome.body.message, 'Welcome, asha!');
        assert.equal((await signout(signin.cookie)).status, 200);
        assert.equal((await me(signin.cookie)).status, 401);
    });

    it('rejects /me and protected routes without a cookie', async () => {
        assert.equal((await me()).status, 401);
        assert.equal((await app.request('GET', '/api/protected/welcome')).status, 401);
    });

    it('rejects a made-up token', async () => {
        assert.equal((await me('access_token=junk')).status, 401);
    });

    it('creates a session on signin and deletes it on signout', async () => {
        const { cookie } = await app.createSignedInUser();
        assert.equal(await sessionCount(), 1);
        const res = await signout(cookie);
        assert.match(res.setCookie, /access_token=;/);
        assert.equal(await sessionCount(), 0);
    });

    it('keeps other devices signed in after one signs out', async () => {
        const phone = await app.createSignedInUser();
        const laptop = await app.createSignedInUser();
        await signout(laptop.cookie);
        assert.equal((await me(laptop.cookie)).status, 401);
        assert.equal((await me(phone.cookie)).status, 200);
    });

    it('rejects a session that has expired in the database', async () => {
        const { cookie } = await app.createSignedInUser();
        await getPrismaClient().session.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
        assert.equal((await me(cookie)).status, 401);
    });

    it('rejects the cookie of a deleted user', async () => {
        const { cookie } = await app.createSignedInUser();
        await resetDb();
        assert.equal((await me(cookie)).status, 401);
    });

    it('lets signout succeed with no cookie or a bad one', async () => {
        assert.equal((await signout()).status, 200);
        assert.equal((await signout('access_token=junk')).status, 200);
    });
});
