import http from 'node:http';
import { createApp } from './app.js';
import { attachWebSocketServer } from './ws.js';
import { config } from './config.js';
import { closePool } from './db.js';

const server = http.createServer(createApp());
const wss = attachWebSocketServer(server);

server.listen(config.port, '0.0.0.0', () => {
  console.log(`Backend listening on port ${config.port} (HTTP + WS at /ws)`);
});

// clean shutdown (needed for Docker and Render)
const shutdown = () => {
  wss.clients.forEach((c) => c.terminate());   // close open websocket connections first
  server.close(async() => {
    await closePool();                          // release DB connections
    process.exit(0)
  });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);