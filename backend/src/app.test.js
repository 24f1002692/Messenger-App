import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import request from 'supertest';
import { WebSocket } from 'ws';
import { createApp } from './app.js';
import { attachWebSocketServer } from './ws.js';

test('GET /health returns ok', async () => {
    const res = await request(createApp()).get('/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.ok, true);
});

test('GET /api/hello returns a message', async () => {
    const res = await request(createApp()).get('/api/hello');
    assert.equal(res.status, 200);
    assert.equal(res.body.message, 'Hello from backend of Messenger app');
});

test('POST /api/echo returns the body', async () => {
    const res = await request(createApp()).post('/api/echo').send({ name: 'test' });
    assert.deepEqual(res.body, { received: { name: 'test' } });
});

test('unknown route returns 404', async () => {
    const res = await request(createApp()).get('/nope');
    assert.equal(res.status, 404);
});

test('websocket broadcasts a message to connected clients', async () => {
    const server = http.createServer();
    const wss = attachWebSocketServer(server);
    await new Promise((resolve) => server.listen(0, resolve));
    const { port } = server.address();

    const client = new WebSocket(`ws://localhost:${port}/ws`);
    const received = new Promise((resolve) => {
        client.on('message', (data) => {
            const msg = JSON.parse(data.toString());
            if (msg.type === 'message') resolve(msg);
        });
    });

    await new Promise((resolve) => client.on('open', resolve));
    client.send('hi');

    const msg = await received;
    assert.equal(msg.text, 'hi');

    client.close();
    wss?.close();
    await new Promise((resolve) => server.close(resolve));
});