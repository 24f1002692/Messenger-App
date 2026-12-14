import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.ts";
import { config } from "../config.js";

let client;

export function getPrismaClient(){
    if(!client){
        if(!config.databaseUrl){
            throw new Error("DATABASE URL NOT SET");
        }

        const adapter = new PrismaPg({
            connectionString: config.databaseUrl,
            ssl: config.databaseSsl ? { rejectUnauthorized: false } : undefined
        });
        client = new PrismaClient({ adapter });
    }
    return client;
}

export async function disconnectPrismaClient() {
    if (client) {
        await client.$disconnect();
        client = undefined;
    }
}