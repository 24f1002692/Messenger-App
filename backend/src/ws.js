import { WebSocketServer, WebSocket } from "ws";
import { parseCookie } from "cookie";
import { config } from "./config.js";
import { COOKIE_NAME, verifyToken } from "./lib/token.js";
import { findById } from "./models/user.js";
import { register, unregister } from "./lib/wsRegistry.js";
import { isSessionActive } from "./models/session.js";

const SESSION_ENDED = 4401;
const MAX_TIMER_MS = 2 ** 31 - 1; 

function reject(socket, status, message){
    socket.write(`HTTP/1.1 ${status} ${message}\r\nConnection: close\r\n\r\n`);
    socket.destroy();
}

async function authenticate(req){
    const token = parseCookie(req.headers.cookie ?? "")[COOKIE_NAME];
    if(!token) return null;
    let payload;
    try{
        payload = verifyToken(token);
    }catch {
        return null;
    }
    if (!(await isSessionActive(payload.jti, payload.sub))) return null;
    const user = await findById(payload.sub);
    return user ? { user, token, exp: payload.exp } : null;
}

export function attachWebSocketServer(server){
    const wss = new WebSocketServer({ noServer: true, maxPayload: 4 * 1024 });

    server.on("upgrade", async(req, socket, head) => {
        socket.on('error', () => socket.destroy());

        const pathname = req.url?.split('?')[0];
        if (pathname !== '/ws') return reject(socket, 400, 'Bad Request');

        // WebSockets ignore CORS, so check Origin ourselves (browsers always send it)
        const origin = req.headers.origin;
        if (origin && !config.corsOrigins.includes(origin)) {
            return reject(socket, 403, 'Forbidden');
        }

        try {
            const session = await authenticate(req);
            if (!session) return reject(socket, 401, 'Unauthorized');

            wss.handleUpgrade(req, socket, head, (ws) => {
                ws.user = session.user;
                ws.token = session.token;
                ws.sessionExp = session.exp;
                wss.emit('connection', ws, req);
            });
        } catch (err) {
            console.error('WS upgrade failed:', err);
            reject(socket, 500, 'Internal Server Error');
        }
    });

    wss.on("connection", (socket) => {
        socket.on("error", (err) => {
            console.error(`WS error (${socket.user.username}):`, err.message);
        });
        console.log(`WS connected: ${socket.user.username} (total: ${wss.clients.size})`);

        register(socket.token, socket);
        const msLeft = Math.min(socket.sessionExp * 1000 - Date.now(), MAX_TIMER_MS);
        const expiryTimer = setTimeout(() => socket.close(SESSION_ENDED, 'Session expired'), Math.max(msLeft, 0));
        expiryTimer.unref();

        socket.send(
            JSON.stringify({ type: "system", text: "Connected to chat server" })
        );

        socket.on("message", (data) => {
            const payload = JSON.stringify({
                type: "message",
                from: socket.user.username,
                text: data.toString(),
                at: Date.now()
            });

            for (const client of wss.clients) {
                if (client.readyState === WebSocket.OPEN) client.send(payload);
            }
        });

        socket.on("close", () => {
            clearTimeout(expiryTimer);
            unregister(socket.token, socket);
            console.log(`WS disconnected: ${socket.user.username} (total: ${wss.clients.size})`);
        });
    });

    return wss;
}