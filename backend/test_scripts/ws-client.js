import { WebSocket } from 'ws';

const url = process.argv[2] || 'ws://localhost:3000/ws';
const socket = new WebSocket(url);

socket.on('open', () => {
  console.log('connected to', url);
  socket.send(`hello from test client at ${new Date().toISOString()}`);
});

socket.on('message', (data) => console.log('received:', data.toString()));
socket.on('close', () => console.log('closed'));
socket.on('error', (err) => console.error('error:', err.message));