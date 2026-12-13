// Shared by the scripts. Imports nothing from src/: src/env.ts validates on
// import, and the target must be confirmed first.

const args = process.argv.slice(2);

export const option = (name: string) =>
    args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);

export const dryRun = args.includes("--dry-run");

/**
 * Reads api/.env, then exits unless --confirm-host names the host of
 * DATABASE_URL. Only the host is ever printed, never the connection string.
 */
export function confirmedHost(): string {
    try {
        process.loadEnvFile();
    } catch {}
    let host: string;
    try {
        host = new URL(process.env.DATABASE_URL ?? "").host;
    } catch {
        // Node's own error would print the whole URL, password included.
        console.error("DATABASE_URL is missing or not a valid URL");
        process.exit(1);
    }
    if (option("confirm-host") !== host) {
        console.error(
            `Refusing to run on ${host}: pass --confirm-host=${host}`,
        );
        process.exit(1);
    }
    return host;
}
