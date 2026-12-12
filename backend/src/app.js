import express from 'express';
import cors from 'cors';

import { config } from './config.js';
import { query } from './db.js';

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

    // checks the database connection (kept separate so /health stays DB-independent)
    app.get('/health/db', async (req, res) => {
        try {
            await query('SELECT 1');
            res.json({ ok: true });
        } catch (err) {
            console.error('DB health check failed:', err.message);
            res.status(503).json({ ok: false, error: 'Database unavailable' });
        }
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