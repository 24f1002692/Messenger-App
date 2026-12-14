import "dotenv/config.js";

Object.assign(process.env, {
    NODE_ENV: "test",
    DATABASE_URL: process.env.TEST_DATABASE_URL,
    DATABASE_SSL: 'false',
    JWT_SECRET: 'test-secret-that-is-at-least-32-characters-long',
    AUTH_TOKEN_TTL_DAYS: '7',
    BCRYPT_ROUNDS: '4',  
    DEFAULT_PHONE_COUNTRY: 'IN',
    CORS_ORIGIN: 'http://localhost:5173',
    COOKIE_SECURE: 'false',
    COOKIE_SAMESITE: 'lax',
    TRUST_PROXY: '0',
    RATE_LIMIT_WINDOW_MINUTES: '15',
    RATE_LIMIT_SIGNIN_MAX: '1000',      // the rate limit has its own test file
});