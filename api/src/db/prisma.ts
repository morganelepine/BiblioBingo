import { PrismaNeon } from "@prisma/adapter-neon";
import { env } from "../env.js";
import { PrismaClient } from "../generated/prisma/client.js";

export const prisma = new PrismaClient({
    adapter: new PrismaNeon({ connectionString: env.DATABASE_URL }),
});

export type Db = typeof prisma;
