import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhone } from '../../src/lib/phone.js';

describe("normalizePhone function", () => {
    for (const input of ['9876543210', '98765 43210', '+91 98765-43210', '09876543210']) {
        it(`normalizes "${input}"`, () => {
            assert.equal(normalizePhone(input), "+919876543210");
        });
    }

    for (const input of ['', '123', 'hello', 'call me at 9123456780 ok', '9876543210@mail.com']) {
        it(`rejects "${input}"`, () => {
            assert.equal(normalizePhone(input), null);
        });
    }
});