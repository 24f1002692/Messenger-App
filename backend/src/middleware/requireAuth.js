import { COOKIE_NAME, verifyToken, clearAuthCookie } from "../lib/token.js";
import { findById } from "../models/user.js";
import { isSessionActive } from "../models/session.js";

export async function requireAuth(req, res, next){
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) {
        return res.status(401).json({ error: 'Authentication required' });
    }

    let payload;
    try {
        payload = verifyToken(token);
    }catch{
        clearAuthCookie(res);
        return res.status(401).json({
            error: "Invalid or expired session"
        });
    }

    const active = await isSessionActive(payload.jti, payload.sub);
    const user = active ? await findById(payload.sub) : null;
    if (!user) {
        clearAuthCookie(res);
        return res.status(401).json({ error: 'Invalid or expired session' });
    }

    req.user = user;
    next();
}