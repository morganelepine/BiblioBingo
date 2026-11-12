// Tests run against a real Postgres (never mocks), but never the dev or prod one:
// TEST_DATABASE_URL / TEST_DIRECT_URL must point to a dedicated database.
export function loadTestDatabaseEnv(): { pooled: string; direct: string } {
    try {
        process.loadEnvFile();
    } catch {}

    const pooled = process.env.TEST_DATABASE_URL;
    const direct = process.env.TEST_DIRECT_URL;
    if (!pooled || !direct) {
        throw new Error(
            "TEST_DATABASE_URL and TEST_DIRECT_URL must be set (see .env.example).",
        );
    }
    if (
        pooled === process.env.DATABASE_URL ||
        direct === process.env.DIRECT_URL
    ) {
        throw new Error(
            "The test database must differ from DATABASE_URL / DIRECT_URL.",
        );
    }
    return { pooled, direct };
}
