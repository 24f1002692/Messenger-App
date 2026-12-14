import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { signToken, verifyToken, setAuthCookie, clearAuthCookie, COOKIE_NAME } from '../../src/lib/token.js';

const user = { id: 'user-id', username: 'asha', email: 'asha@example.com', phone: '+919876543210' };
const secret = process.env.JWT_SECRET;

describe("signToken / verifyToken", () => {
    it("puts the user id, session id and username in the token", () => {
        const payload = verifyToken(signToken(user, 'session-id'));
        assert.equal(payload.sub, 'user-id');
        assert.equal(payload.jti, 'session-id');
        assert.equal(payload.username, 'asha');
        assert.equal(payload.exp - payload.iat, 7 * 24 * 60 * 60);
    });

    it('does not put email or phone in the token', () => {
        const payload = verifyToken(signToken(user, 'session-id'));
        assert.equal(payload.email, undefined);
        assert.equal(payload.phone, undefined);
    });

    it("rejects a tampered token", () => {
        const [header, , signature] = signToken(user, "session-id").split('.');
        const fakeToken = Buffer.from(JSON.stringify({ sub: 'someone-else', iss: 'messenger-app' })).toString('base64url');    // iss -> issuer
        assert.throws(() => verifyToken(`${header}.${fakeToken}.${signature}`), /invalid signature/);
    });

    it('rejects a token signed with another secret', () => {
        const token = jwt.sign({}, 'another-secret-another-secret-1234', { issuer: 'messenger-app' });
        assert.throws(() => verifyToken(token), /invalid signature/);
    });

    it('rejects a token from another issuer', () => {
        const token = jwt.sign({}, secret, { issuer: 'other-app' });
        assert.throws(() => verifyToken(token), /issuer/);
    });

    it('rejects an expired token', () => {
        const token = jwt.sign({ exp: Math.floor(Date.now() / 1000) - 10 }, secret, { issuer: 'messenger-app' });
        assert.throws(() => verifyToken(token), /expired/);
    });
});

describe("auth cookie", () => {
    const fakeResponse = () => {
        const calls = [];
        return {
            calls,
            cookie: (...args) => calls.push(args),
            clearCookie: (...args) => calls.push(args)
        };
    };

    it("auth cookie is set as httpOnly, lax and valid for 7 days", () => {
        const res = fakeResponse();
        setAuthCookie(res, 'token');
        const [name, value, options] = res.calls[0];
        assert.equal(name, COOKIE_NAME);
        assert.equal(value, 'token');
        assert.equal(options.httpOnly, true);
        assert.equal(options.sameSite, 'lax');
        assert.equal(options.maxAge, 7 * 24 * 60 * 60 * 1000);
    });

    it('auth cookie is cleared with the same options', () => {
        const res = fakeResponse();
        clearAuthCookie(res);
        const [name, options] = res.calls[0];
        assert.equal(name, COOKIE_NAME);
        assert.equal(options.path, '/');
        assert.equal(options.httpOnly, true);
    });
});