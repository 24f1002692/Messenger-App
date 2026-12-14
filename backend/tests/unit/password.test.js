import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword, burnPasswordCheck } from "../../src/lib/password.js";

describe("password function", () => {
    it("stores a hash, not a plain password", async() => {
        const hash = await hashPassword("secret123");
        assert.notEqual(hash, "secret123");
        assert.match(hash, /^\$2[aby]\$/);
    });

    it('gives a different hash each time (salted)', async () => {
        assert.notEqual(await hashPassword('secret123'), await hashPassword('secret123'));
    });

    it("accepts the right password and rejects a wrong password", async() => {
        const hash = await hashPassword('secret123');
        assert.equal(await verifyPassword('secret123', hash), true);
        assert.equal(await verifyPassword('secret124', hash), false);
    });

    it('burnPasswordCheck finishes without returning anything', async () => {
        assert.equal(await burnPasswordCheck('anything'), undefined);
    });
});