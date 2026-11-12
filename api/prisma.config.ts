import { defineConfig, env } from "prisma/config";

// Prisma 7 no longer reads .env itself; Vercel injects env vars directly.
try {
    process.loadEnvFile();
} catch {}

export default defineConfig({
    schema: "prisma/schema.prisma",
    migrations: { path: "prisma/migrations" },
    // Direct (non-pooled) URL: migrations need a session-level connection.
    datasource: { url: env("DIRECT_URL") },
});
