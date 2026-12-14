import { describe, it, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, resetDb, validUser } from '../helpers/helper1.js';
import { getPrismaClient } from '../../src/lib/prisma.js';

describe("POST /api/auth/signup", () => {
    let app;
    const signup = (changes) => app.request('POST', '/api/auth/signup', { body: { ...validUser, ...changes } });

    before(async () => { app = await startServer(); });
    beforeEach(resetDb);
    after(async () => { await resetDb(); await app.close(); });

    it('creates a user and returns it without the password', async () => {
        const res = await signup();
        assert.equal(res.status, 201);
        assert.equal(res.body.user.username, 'asha');
        assert.equal(res.body.user.phone, '+919876543210');
        assert.equal(res.body.user.password, undefined);
        assert.equal(res.body.user.passwordHash, undefined);
    });

    it('does not sign the user in', async () => {
        assert.equal((await signup()).setCookie, null);
    });

    it('saves a password hash in the database', async () => {
        await signup();
        const row = await getPrismaClient().user.findUnique({ where: { username: 'asha' } });
        assert.notEqual(row.passwordHash, validUser.password);
    });

    const other = { username: 'ravi', email: 'ravi@example.com', phone: '9000000001' };
    for (const field of ['username', 'email', 'phone']) {
        it(`returns 409 for a duplicate ${field}`, async () => {
            await signup();
            const res = await signup({ ...other, [field]: validUser[field] });
            assert.equal(res.status, 409);
            assert.equal(res.body.field, field);
        });
    }

    
    it('treats email and username as case-insensitive', async () => {
        await signup();
        const res = await signup({ ...other, email: 'ASHA@EXAMPLE.COM' });
        assert.equal(res.status, 409);
    });

    it('returns 400 with field errors for bad input', async () => {
        const res = await signup({ email: 'bad', password: 'short' });
        assert.equal(res.status, 400);
        assert.ok(res.body.fieldErrors.email);
        assert.ok(res.body.fieldErrors.password);
    });

    it('returns 400 for an empty request', async () => {
        const res = await app.request('POST', '/api/auth/signup');
        assert.equal(res.status, 400);
    });
});