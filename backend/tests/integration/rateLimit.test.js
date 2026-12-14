import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';

// must be set BEFORE the app is imported, so the imports below are dynamic
process.env.RATE_LIMIT_SIGNIN_MAX = '3';
const { startServer, resetDb, validUser } = await import("../helpers/helper1.js");

describe('signin rate limit', () => {
    let app;
    const signin = (password, headers) =>
        app.request('POST', '/api/auth/signin', { body: { identifier: validUser.email, password }, headers });

    before(async () => {
        app = await startServer();
        await resetDb();
        await app.request('POST', '/api/auth/signup', { body: validUser });
    });
    after(async () => { await resetDb(); await app.close(); });

    it('blocks after 3 failures, and successful signins do not count', async () => {
        for (let i = 0; i < 5; i++) assert.equal((await signin(validUser.password)).status, 200);
        for (let i = 0; i < 3; i++) assert.equal((await signin('wrong-pass1')).status, 401);
        assert.equal((await signin('wrong-pass1')).status, 429);
    });

    it('cannot be bypassed with a fake X-Forwarded-For header', async () => {
        assert.equal((await signin('wrong-pass1', { 'X-Forwarded-For': '1.2.3.4' })).status, 429);
    });
});
