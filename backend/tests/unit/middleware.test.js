import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { requireTrustedOrigin } from '../../src/middleware/originCheck.js';
import { requireAuth } from '../../src/middleware/requireAuth.js';
import { validateBody } from '../../src/middleware/validate.js';
import { errorHandler } from '../../src/middleware/errorHandler.js';
import { signinSchema } from '../../src/validators/auth.js';

const fakeResponse = () => {
    const res = { statusCode: 200, body: null, clearCookie: mock.fn() };
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (body) => { res.body = body; return res; };
    return res;
};

const run = (middleware, req) => {
    const res = fakeResponse();
    const next = mock.fn();
    middleware(req, res, next);
    return { res, passed: next.mock.callCount() === 1 };
};

describe('requireTrustedOrigin', () => {
    it('allows GET from any origin', () => {
        assert.equal(run(requireTrustedOrigin, { method: 'GET', headers: { origin: 'http://evil.com' } }).passed, true);
    });

    it('allows POST from a trusted origin or with no origin', () => {
        assert.equal(run(requireTrustedOrigin, { method: 'POST', headers: { origin: 'http://localhost:5173' } }).passed, true);
        assert.equal(run(requireTrustedOrigin, { method: 'POST', headers: {} }).passed, true);
    });

    it('blocks POST from an unknown origin', () => {
        const { res, passed } = run(requireTrustedOrigin, { method: 'POST', headers: { origin: 'http://evil.com' } });
        assert.equal(passed, false);
        assert.equal(res.statusCode, 403);
    });
});

describe('requireAuth (without a database)', () => {
    it('returns 401 when there is no cookie', async () => {
        const res = fakeResponse();
        await requireAuth({ cookies: {} }, res, mock.fn());
        assert.equal(res.statusCode, 401);
        assert.equal(res.body.error, 'Authentication required');
    });

    it('returns 401 and clears the cookie for a bad token', async () => {
        const res = fakeResponse();
        await requireAuth({ cookies: { access_token: 'junk' } }, res, mock.fn());
        assert.equal(res.statusCode, 401);
        assert.equal(res.clearCookie.mock.callCount(), 1);
    });
});

describe('validateBody', () => {
    it('passes valid data on, cleaned', () => {
        const req = { body: { identifier: ' a@b.com ', password: 'x' } };
        assert.equal(run(validateBody(signinSchema), req).passed, true);
        assert.equal(req.body.identifier, 'a@b.com');
    });

    it('returns 400 with field errors', () => {
        const { res, passed } = run(validateBody(signinSchema), { body: undefined });
        assert.equal(passed, false);
        assert.equal(res.statusCode, 400);
        assert.ok(res.body.fieldErrors.identifier);
    });
});

describe('errorHandler', () => {
    it('hides internal error details', (t) => {
        t.mock.method(console, 'error', () => {});
        const res = fakeResponse();
        errorHandler(new Error('database password is abc'), {}, res, mock.fn());
        assert.equal(res.statusCode, 500);
        assert.deepEqual(res.body, { error: 'Internal server error' });
    });
});
