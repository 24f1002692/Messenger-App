import { getPrismaClient } from "../lib/prisma.js";
import { config } from "../config.js";

export async function createSession(userId) {
    const expiresAt = new Date(Date.now() + config.tokenTtlDays * 24 * 60 * 60 * 1000);
    const { id } = await getPrismaClient().session.create({ data: { userId, expiresAt } });
    return id;
}

export async function isSessionActive(id, userId) {
    if (!id || !userId) return false;   // Prisma ignores undefined filters, so check first
    const row = await getPrismaClient().session.findFirst({
        where: { id, userId, expiresAt: { gt: new Date() } }
    });
    return row !== null;
}

export async function deleteSession(id) {
    if (!id) return;
    await getPrismaClient().session.deleteMany({ where: { id } });
}