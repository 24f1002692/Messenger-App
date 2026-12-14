import { getPrismaClient } from "../lib/prisma.js";

// DB record -> object that is safe to send to the client
export function toPublicUser(user){
    return {
        id: user.id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        emailVerified: user.emailVerifiedAt !== null,
        phoneVerified: user.phoneVerifiedAt !== null,
        createdAt: user.createdAt
    };
}

const withoutPassword = { passwordHash: true };
export async function createUser({username, email, phone, passwordHash }) {
    const user = await getPrismaClient().user.create({
        data: {
            username, email, phone, passwordHash
        },
        omit: withoutPassword,    // withoutPassword tells prisma not to return the passwordHash field in user variable
    });

    return toPublicUser(user);
}

export async function findById(id){
    const user = await getPrismaClient().user.findUnique({
        where: { id },
        omit: withoutPassword 
    });

    return user ? toPublicUser(user) : null;
}

export async function findForLogin({ email, phone }) {
    const conditions = [
        ...(email ? [{ email }] : []),
        ...(phone ? [{ phone }] : []),
    ];
    if (conditions.length === 0) return null;

    return getPrismaClient().user.findFirst({ where: { OR: conditions } });
}

export function uniqueViolationField(err) {
    if (err?.code !== 'P2002') return null;
    const constraint = err.meta?.driverAdapterError?.cause?.constraint;
    const hints = [constraint?.index, ...(constraint?.fields ?? []), err.meta?.target]
        .flat()
        .filter(Boolean)
        .map(String);
    return ['username', 'email', 'phone'].find((field) =>
        hints.some((h) => h === field || h === `users_${field}_key`)) ?? null;
}