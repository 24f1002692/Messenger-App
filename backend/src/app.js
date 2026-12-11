import express from 'express';
import cors from 'cors';

import { config } from './config.js';

export function createApp() {
    const app = express();
    app.use(cors({
        origin: config.corsOrigins
    }));
    app.use(express.json());   // body parser

    // used by Render and CI to check the server is alive
    app.get('/health', (req, res) => {
        res.json({ ok: true, uptime: process.uptime() });
    });

    // dummy API endpoints
    app.get('/api/hello', (req, res) => {
        res.json({ message: 'Hello from backend of Messenger app' });
    });

    app.post('/api/echo', (req, res) => {
        res.json({ received: req.body });
    });

    app.use((req, res) => {
        res.status(404).json({ error: 'Not found' });
    });

    return app;
}