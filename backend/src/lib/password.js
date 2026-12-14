import bcrypt from "bcryptjs";
import { config } from "../config.js";

export const hashPassword = (plain) => {
    return bcrypt.hash(plain, config.bcryptRounds);
}

export const verifyPassword = (plain, hash) => {
    return bcrypt.compare(plain, hash);
}

// When a signin names a user that doesn't exist we still do one bcrypt compare, so the
// response time doesn't reveal whether the account exists.
let dummyHash;
export async function burnPasswordCheck(plain) {
    dummyHash ??= await bcrypt.hash('not-a-real-password', config.bcryptRounds);
    await bcrypt.compare(plain, dummyHash);
}