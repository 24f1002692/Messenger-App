import { WebSocketServer, WebSocket } from "ws";

export function attachWebSocketServer(server){
    const wss = new WebSocketServer({ server, path: "/ws" });

    wss.on("connection", (socket) => {
        console.log(`WS client connected (total: ${wss.clients.size})`);

        socket.send(
            JSON.stringify({ type: "system", text: "Connected to chat server" })
        );

        socket.on("message", (data) => {
            const payload = JSON.stringify({
                type: "message",
                text: data.toString(),
                at: Date.now()
            });

            for (const client of wss.clients) {
                if (client.readyState === WebSocket.OPEN) client.send(payload);
            }
        });

        socket.on("close", () => {
            console.log(`WS client disconnected (total: ${wss.clients.size})`);
        });
    });

    return wss;
}