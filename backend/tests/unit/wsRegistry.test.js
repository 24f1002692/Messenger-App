import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { register, unregister, closeByToken } from '../../src/lib/wsRegistry.js';

const fakeSocket = () => ({ close: mock.fn() });

describe('wsRegistry', () => {
    it('closes only the sockets of the given token', () => {
        const [a, b, other] = [fakeSocket(), fakeSocket(), fakeSocket()];
        register('token-1', a);
        register('token-1', b);
        register('token-2', other);

        closeByToken('token-1', 4401, 'Signed out');

        assert.deepEqual(a.close.mock.calls[0].arguments, [4401, 'Signed out']);
        assert.equal(b.close.mock.callCount(), 1);
        assert.equal(other.close.mock.callCount(), 0);
    });

    it('forgets unregistered sockets', () => {
        const socket = fakeSocket();
        register('token-3', socket);
        unregister('token-3', socket);
        closeByToken('token-3', 4401, 'Signed out');
        assert.equal(socket.close.mock.callCount(), 0);
    });
});
