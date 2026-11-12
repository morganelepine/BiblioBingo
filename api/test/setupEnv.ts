import { loadTestDatabaseEnv } from "./testDatabase.js";

// Runs before each test file imports the app (src/env.ts validates on import).
const { pooled } = loadTestDatabaseEnv();

Object.assign(process.env, {
    NODE_ENV: "test",
    DATABASE_URL: pooled,
    BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret",
    BETTER_AUTH_URL: "http://localhost:3999",
    TRUSTED_ORIGINS: "bibliobingo://",
    CORS_ORIGINS: "",
    EMAIL_FROM: "BiblioBingo <no-reply@example.com>",
    CRON_SECRET: "test-cron-secret-1234",
    RESEND_API_KEY: "",
    SENTRY_DSN: "",
});
