import { config } from '../config.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

// Browsers always send an Origin header on cross-site requests. If a request that changes
// something (POST/PUT/PATCH/DELETE) comes from an origin we don't know, refuse it. This stops
// another website from making the browser send the user's cookie to our API (CSRF).
// Requests with no Origin (curl, Postman, server-to-server) are not browser cross-site requests.
export function requireTrustedOrigin(req, res, next) {
    if (SAFE_METHODS.has(req.method)) return next();
    const origin = req.headers.origin;
    if (origin && !config.corsOrigins.includes(origin)) {
        return res.status(403).json({ error: 'Origin not allowed' });
    }
    next();
}