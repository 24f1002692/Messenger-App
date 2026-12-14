import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { toPublicUser, uniqueViolationField } from '../../src/models/user.js';

describe('toPublicUser', () => {
    const row = {
        id: '1', username: 'asha', email: 'a@b.com', phone: '+919876543210',
        passwordHash: 'hash', emailVerifiedAt: null, phoneVerifiedAt: new Date(), createdAt: new Date(),
    };

    it('never exposes the password hash', () => {
        assert.equal('passwordHash' in toPublicUser(row), false);
    });

    it('turns verification dates into true/false', () => {
        assert.equal(toPublicUser(row).emailVerified, false);
        assert.equal(toPublicUser(row).phoneVerified, true);
    });
});

describe('uniqueViolationField', () => {
    for (const field of ['username', 'email', 'phone']) {
        it(`finds a duplicate ${field}`, () => {
            const err = { code: 'P2002', meta: { target: [field] } };
            assert.equal(uniqueViolationField(err), field);
        });
    }

    it('returns null for other errors', () => {
        assert.equal(uniqueViolationField(new Error('boom')), null);
        assert.equal(uniqueViolationField({ code: 'P2025' }), null);
    });
});
