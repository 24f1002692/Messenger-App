import { Router } from "express";
import { validateBody } from "../middleware/validate.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { signupSchema, signinSchema } from "../validators/auth.js";
import { createUser, findForLogin, toPublicUser, uniqueViolationField } from "../models/user.js";
import { hashPassword, verifyPassword, burnPasswordCheck } from "../lib/password.js";
import { normalizePhone } from '../lib/phone.js';
import { signToken, verifyToken, setAuthCookie, clearAuthCookie, COOKIE_NAME } from '../lib/token.js';
import { signinLimiter } from "../middleware/rateLimit.js";
import { closeByToken } from "../lib/wsRegistry.js";
import { createSession, deleteSession } from "../models/session.js";

const router = Router();
const FIELD_LABELS = { username: 'Username', email: 'Email', phone: 'Phone number' };

router.post("/signup", validateBody(signupSchema), async(req, res) => {
    const { username, email, phone, password } = req.body;
    try {
        const passwordHash = await hashPassword(password);
        const user = await createUser({ username, email, phone, passwordHash });
        res.status(201).json({
            user
        });
    }catch(err){
        const field = uniqueViolationField(err);
        if(field){
            return res.status(409).json({
                error: `${FIELD_LABELS[field]} is already in use`, field
            });
        }
        throw err;
    }
});

router.post("/signin", signinLimiter, validateBody(signinSchema), async(req, res) => {
    const { identifier, password } = req.body;
    const row = await findForLogin({
        email: identifier.includes("@") ? identifier.toLowerCase() : null,
        phone: identifier.includes("@") ? null : normalizePhone(identifier),
    });

    let valid = false;
    if (row) {
        valid = await verifyPassword(password, row.passwordHash);
    } else {
        await burnPasswordCheck(password);
    }
    // same message for "no such user" and "wrong password"
    if (!valid) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = toPublicUser(row);
    const sessionId = await createSession(user.id);
    setAuthCookie(res, signToken(user, sessionId));
    res.json({ user });
});

router.post('/signout', async (req, res) => {
    const token = req.cookies?.[COOKIE_NAME];
    if (token) {
        let payload = null;
        try {
            payload = verifyToken(token);
        } catch {
            // invalid or expired token: nothing to delete
        }
        await deleteSession(payload?.jti);
        closeByToken(token, 4401, 'Signed out');
    }
    clearAuthCookie(res);
    res.json({ message: 'Signed out' });
});

router.get('/me', requireAuth, (req, res) => {
    res.json({ user: req.user });
});

export default router;