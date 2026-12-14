import jwt from "jsonwebtoken";
import { config } from "../config.js";

export const COOKIE_NAME = "access_token";
const ISSUER = "messenger-app";

// The token carries the user's id (sub) and username. Don't put the password hash, email
// or phone in it: a JWT is signed, not encrypted, so anyone holding it can read it.
export function signToken(user, sessionId) {
    return jwt.sign({
        username: user.username
    }, config.jwtSecret, {
        algorithm: 'HS256',
        subject: user.id,
        jwtid: sessionId,
        issuer: ISSUER,
        expiresIn: `${config.tokenTtlDays}d`,
    });
}

export function verifyToken(token){
    return jwt.verify(token, config.jwtSecret, {
        algorithms: ['HS256'],
        issuer: ISSUER
    });
}

const cookieBase = () => ({
    httpOnly: true,                      // JavaScript in the browser can't read it (XSS protection)
    secure: config.cookieSecure,         // https only in production
    sameSite: config.cookieSameSite,
    path: '/',
});

export function setAuthCookie(res, token) {
    res.cookie(COOKIE_NAME, token, { ...cookieBase(), maxAge: config.tokenTtlDays * 24 * 60 * 60 * 1000 });
}

export function clearAuthCookie(res) {
    res.clearCookie(COOKIE_NAME, cookieBase());
}