import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';

import { config } from './config.js';
import { getPrismaClient } from './lib/prisma.js';
import { errorHandler } from './middleware/errorHandler.js';
import { requireTrustedOrigin } from './middleware/originCheck.js';
import authRoutes from './routes/auth.js';
import protectedRoutes from './routes/protected.js';

export function createApp() {
    const app = express();
    app.set('trust proxy', config.trustProxy);
    app.use(cors({
        origin: config.corsOrigins,
        credentials: true
    }));
    app.use(express.json({ limit: "10kb" }));   // body parser
    app.use(cookieParser());
    app.use(requireTrustedOrigin);

    // used by Render and CI to check the server is alive
    app.get('/health', (req, res) => {
        res.json({ ok: true, uptime: process.uptime() });
    });

    // checks the database connection (kept separate so /health stays DB-independent)
    app.get('/health/db', async (req, res) => {
        try {
            await getPrismaClient().$queryRaw`SELECT 1`;
            res.json({ ok: true });
        } catch (err) {
            console.error('DB health check failed:', err.message);
            res.status(503).json({ ok: false, error: 'Database unavailable' });
        }
    });

    app.use('/api/auth', authRoutes);
    app.use('/api/protected', protectedRoutes);

    app.use((req, res) => {
        res.status(404).json({ error: 'Not found' });
    });

    app.use(errorHandler); 
    
    return app;
}