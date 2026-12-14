import http from 'node:http';
import { createApp } from '../../src/app.js';
import { attachWebSocketServer } from '../../src/ws.js';
import { getPrismaClient, disconnectPrismaClient } from '../../src/lib/prisma.js';

export const validUser = {
    username: 'asha',
    email: 'asha@example.com',
    phone: '9876543210',
    password: 'secret123',
};

export async function resetDb() {
    await getPrismaClient().user.deleteMany();   // sessions are removed by cascade
}

export async function startServer(){
    const server = http.createServer(createApp());
    const wss = attachWebSocketServer(server);
    await new Promise((resolve) => {
        server.listen(0, "127.0.0.1", resolve)
    });
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    async function request(method, path, { body, cookie, headers = {} } = {}) {
        const res = await fetch(baseUrl + path, {
            method,
            headers: {
                ...(body !== undefined && { 'Content-Type': 'application/json' }),
                ...(cookie && { Cookie: cookie }),
                ...headers,
            },
            body: typeof body === 'string' ? body : body && JSON.stringify(body),
        });
        const setCookie = res.headers.get('set-cookie');
        return {
            status: res.status,
            body: await res.json(),
            setCookie,
            cookie: setCookie?.split(';')[0],
        };
    }

        // signup + signin, returns the user and the login cookie
    async function createSignedInUser(data = validUser) {
        await request('POST', '/api/auth/signup', { body: data });
        const res = await request('POST', '/api/auth/signin', {
            body: { identifier: data.email, password: data.password },
        });
        return { user: res.body.user, cookie: res.cookie };
    }

    async function close() {
        wss.clients.forEach((client) => client.terminate());
        server.closeAllConnections();
        await new Promise((resolve) => server.close(resolve));
        await disconnectPrismaClient();
    }

    return { request, createSignedInUser, close, wsUrl: `ws://127.0.0.1:${port}` };
}