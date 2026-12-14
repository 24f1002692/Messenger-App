import { rateLimit } from 'express-rate-limit';
import { config } from '../config.js';

// Counts only FAILED signins (status >= 400), so a normal user is never blocked,
// but someone guessing passwords is stopped after a few tries.
export const signinLimiter = rateLimit({
    windowMs: config.rateLimit.windowMs,
    limit: config.rateLimit.signinMax,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many signin attempts, try again later' },
});