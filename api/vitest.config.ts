import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        globalSetup: ["test/globalSetup.ts"],
        // setupEnv first: src/env.ts validates on import.
        setupFiles: ["test/setupEnv.ts", "test/setupFixtures.ts"],
        // One real database shared by every file: no parallel files.
        fileParallelism: false,
        testTimeout: 30_000,
        hookTimeout: 60_000,
    },
});
