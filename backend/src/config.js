import 'dotenv/config';

export const config = {
    port: Number(process.env.PORT) || 3000,
    corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:8080').split(',').map((s) => s.trim()),
};