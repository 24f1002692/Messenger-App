import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, resetDb, validUser } from '../helpers/helper1.js';

describe('POST /api/auth/signin', () => {
    let app;
    const signin = (identifier, password = validUser.password) =>
        app.request('POST', '/api/auth/signin', { body: { identifier, password } });

    before(async () => {
        app = await startServer();
        await resetDb();
        await app.request('POST', '/api/auth/signup', { body: validUser });
    });
    after(async () => { await resetDb(); await app.close(); });

    for (const identifier of ['asha@example.com', 'ASHA@Example.com', '9876543210', '+91 98765-43210']) {
        it(`signs in with "${identifier}"`, async () => {
            const res = await signin(identifier);
            assert.equal(res.status, 200);
            assert.equal(res.body.user.username, 'asha');
            assert.match(res.setCookie, /^access_token=.+HttpOnly/);
        });
    }

    it('does not sign in with the username', async () => {
        assert.equal((await signin('asha')).status, 401);
    });

    it('gives the same answer for a wrong password and an unknown user', async () => {
        const wrongPassword = await signin('asha@example.com', 'wrong-pass1');
        const unknownUser = await signin('nobody@example.com');
        assert.equal(wrongPassword.status, 401);
        assert.equal(unknownUser.status, 401);
        assert.deepEqual(wrongPassword.body, unknownUser.body);
        assert.equal(wrongPassword.setCookie, null);
    });

    it('signs in by email even when the email looks like another user\'s phone', async () => {
        const ravi = { username: 'ravi', email: '9876543210@mail.com', phone: '9000000001', password: 'ravipass123' };
        await app.request('POST', '/api/auth/signup', { body: ravi });
        const res = await signin(ravi.email, ravi.password);
        assert.equal(res.status, 200);
        assert.equal(res.body.user.username, 'ravi');
    });

    it('returns 400 when the password is missing', async () => {
        const res = await app.request('POST', '/api/auth/signin', { body: { identifier: 'asha@example.com' } });
        assert.equal(res.status, 400);
    });
});