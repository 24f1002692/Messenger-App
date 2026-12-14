import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

// every route in this file requires a signed-in user
router.use(requireAuth);

// GET /api/protected/welcome
router.get('/welcome', (req, res) => {
    res.json({ message: `Welcome, ${req.user.username}!` });
});

export default router;