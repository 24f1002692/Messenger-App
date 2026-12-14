import 'dotenv/config';
const isProd = process.env.NODE_ENV === 'production';

export const config = {
    port: Number(process.env.PORT) || 3000,
    corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:8080').split(',').map((s) => s.trim()),
    databaseUrl: process.env.DATABASE_URL,
    databaseSsl: process.env.DATABASE_SSL === 'true',

    jwtSecret: process.env.JWT_SECRET,
    tokenTtlDays: Number(process.env.AUTH_TOKEN_TTL_DAYS) || 7,
    bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || 12,
    defaultPhoneCountry: process.env.DEFAULT_PHONE_COUNTRY || "IN",
    cookieSecure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : isProd,
    cookieSameSite: process.env.COOKIE_SAMESITE || 'lax',
    trustProxy: process.env.TRUST_PROXY !== undefined ? Number(process.env.TRUST_PROXY) : (isProd ? 1 : 0),
    rateLimit: {
        windowMs: (Number(process.env.RATE_LIMIT_WINDOW_MINUTES) || 15) * 60 * 1000,
        signinMax: Number(process.env.RATE_LIMIT_SIGNIN_MAX) || 10,   // failed attempts per IP per window
    },
};

// Called once at startup (server.js) so a bad config fails fast instead of at first signin.
export function assertAuthConfig() {
    if (!config.jwtSecret || config.jwtSecret.length < 32) {
        throw new Error('JWT_SECRET must be set and at least 32 characters long');
    }
    if (!['lax', 'strict', 'none'].includes(config.cookieSameSite)) {
        throw new Error('COOKIE_SAMESITE must be one of: lax, strict, none');
    }
    if (config.cookieSameSite === 'none' && !config.cookieSecure) {
        throw new Error('COOKIE_SAMESITE=none requires secure cookies (COOKIE_SECURE=true)');
    }
}