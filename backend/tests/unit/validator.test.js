import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { signupSchema, signinSchema } from '../../src/validators/auth.js';
import { validUser } from '../helpers/helper1.js';

const signup = (changes) => signupSchema.safeParse({ ...validUser, ...changes });

describe('signupSchema', () => {
    it('accepts valid data and normalizes it', () => {
        const result = signup({ username: '  Asha ', email: ' Asha@Example.COM ' });
        assert.equal(result.success, true);
        assert.equal(result.data.username, 'asha');
        assert.equal(result.data.email, 'asha@example.com');
        assert.equal(result.data.phone, '+919876543210');
    });

    const invalid = [
        ['short username', { username: 'ab' }],
        ['long username', { username: 'a'.repeat(21) }],
        ['username starting with a number', { username: '1asha' }],
        ['username with a space', { username: 'as ha' }],
        ['bad email', { email: 'asha.example.com' }],
        ['bad phone', { phone: '12345' }],
        ['short password', { password: 'abc123' }],
        ['password without a number', { password: 'abcdefgh' }],
        ['password without a letter', { password: '12345678' }],
        ['password over 72 bytes', { password: 'a1'.repeat(37) }],
        ['unknown field', { isAdmin: true }],
    ];
    for (const [name, changes] of invalid) {
        it(`rejects ${name}`, () => {
            assert.equal(signup(changes).success, false);
        });
    }
});

describe('signinSchema', () => {
    it('accepts an identifier and password', () => {
        assert.equal(signinSchema.safeParse({ identifier: 'a@b.com', password: 'x' }).success, true);
    });

    it('rejects empty or missing values', () => {
        assert.equal(signinSchema.safeParse({ identifier: '  ', password: 'x' }).success, false);
        assert.equal(signinSchema.safeParse({ identifier: 'a@b.com', password: '' }).success, false);
        assert.equal(signinSchema.safeParse({}).success, false);
    });
});
