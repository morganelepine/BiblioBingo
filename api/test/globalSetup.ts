import { execSync } from "node:child_process";
import { loadTestDatabaseEnv } from "./testDatabase.js";

// Brings the test database up to the latest migration before any test runs.
export default function setup() {
    const { direct } = loadTestDatabaseEnv();
    execSync("npx prisma migrate deploy", {
        stdio: "ignore",
        env: { ...process.env, DIRECT_URL: direct },
    });
}
