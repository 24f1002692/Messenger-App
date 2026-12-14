import { z } from "zod";
import { normalizePhone } from "../lib/phone.js";

const username = z.string().trim().toLowerCase()
    .min(3, "Username must be atleast 3 characters")
    .max(20, "Username must be atmost 20 characters")
    .regex(/^[a-z][a-z0-9_]*$/, "Username must start with a letter and use only letters, numbers and underscores");

const email = z.string().trim().toLowerCase()
    .max(254, "Email is too long")
    .pipe(z.email("Invalid email address"));

const phone = z.string().trim().transform((value, ctx) => {
    const normalized = normalizePhone(value);
    if (!normalized) {
        ctx.addIssue({ code: 'custom', message: 'Invalid phone number' });
        return z.NEVER;
    }
    return normalized;
});

// bcrypt only uses the first 72 bytes, so longer passwords would be silently cut off
const password = z.string()
    .min(8, 'Password must be at least 8 characters')
    .refine((v) => Buffer.byteLength(v, 'utf8') <= 72, 'Password is too long')
    .regex(/[A-Za-z]/, 'Password must contain at least one letter')
    .regex(/[0-9]/, 'Password must contain at least one number');

export const signupSchema = z.strictObject({ username, email, phone, password });

export const signinSchema = z.strictObject({
    identifier: z.string().trim().min(1, 'Email, or phone is required').max(254).refine((v) => !v.includes('\0'), 'Invalid characters'),
    password: z.string().min(1, 'Password is required').max(128),
});