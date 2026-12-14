// Remembers which open WebSockets belong to which login session (token), so that
// signing out can close them. One browser = one token, so all tabs of that browser are closed;
// the same user on another device has a different token and stays connected.
const socketsByToken = new Map();

export function register(token, ws) {
    if (!socketsByToken.has(token)) socketsByToken.set(token, new Set());
    socketsByToken.get(token).add(ws);
}

export function unregister(token, ws) {
    const set = socketsByToken.get(token);
    if (!set) return;
    set.delete(ws);
    if (set.size === 0) socketsByToken.delete(token);
}

export function closeByToken(token, code, reason) {
    for (const ws of socketsByToken.get(token) ?? []) {
        ws.close(code, reason);
    }
}