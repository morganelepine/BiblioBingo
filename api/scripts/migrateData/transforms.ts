// Pure conversions from the Supabase rows to the Neon schema (tested in
// test/migrateData.test.ts). Anything unexpected throws: the dry run must
// surface it rather than copy something half right.

const PERIODS: Record<string, string> = {
    printemps: "spring",
    été: "summer",
    automne: "autumn",
    hiver: "winter",
};

// theme_period was renamed to English (migration 20261113090000).
export function translatePeriods(periods: string[] | null): string[] {
    return (periods ?? []).map((period) => {
        const translated = PERIODS[period];
        if (!translated) throw new Error(`Unknown theme period: ${period}`);
        return translated;
    });
}

// Timestamps come as text from the script (exact, microseconds kept).
type Timestamp = string | Date;

export type SupabaseAuthUser = {
    id: string;
    email: string | null;
    email_confirmed_at: Timestamp | null;
    encrypted_password: string | null;
    created_at: Timestamp;
    updated_at: Timestamp | null;
};

// One Supabase account → a Better Auth user plus its email/password account.
// Same id and same bcrypt hash: nobody has to choose a new password
// (src/auth.ts verifies "$2…" hashes with bcrypt).
export function toAuthRows(source: SupabaseAuthUser) {
    if (!source.email) throw new Error(`Account ${source.id} has no e-mail`);
    const hash = source.encrypted_password;
    if (!hash?.startsWith("$2")) {
        throw new Error(`Account ${source.id} has no bcrypt password hash`);
    }
    const updatedAt = source.updated_at ?? source.created_at;
    return {
        user: {
            id: source.id,
            name: "",
            // Better Auth looks e-mails up lowercased.
            email: source.email.toLowerCase(),
            email_verified: source.email_confirmed_at !== null,
            created_at: source.created_at,
            updated_at: updatedAt,
        },
        account: {
            // One credential account per user: its id can be the user's,
            // which keeps reruns idempotent.
            id: source.id,
            account_id: source.id,
            provider_id: "credential",
            user_id: source.id,
            password: hash,
            created_at: source.created_at,
            updated_at: updatedAt,
        },
    };
}

// Supabase granted size-tier cards once per account ("main_grid_tier"); the
// API grants them once per edition ("main_grid_tier:<year the edition starts>").
// Migrated cards count for the edition of the user's current main grid,
// otherwise resizing it this year would grant them again.
export function migrateGrantReason(
    reason: string | null,
    mainEditionStart: Date | null,
): string | null {
    if (reason !== "main_grid_tier") return reason;
    if (!mainEditionStart) {
        throw new Error("main_grid_tier card for a user without a main grid");
    }
    return `main_grid_tier:${mainEditionStart.getUTCFullYear()}`;
}
