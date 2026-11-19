import { z } from "zod";

const commaList = z
    .string()
    .optional()
    .transform((value) =>
        (value ?? "")
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
    );

const schema = z.object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    // Pooled Neon URL (runtime). Migrations use DIRECT_URL via prisma.config.ts.
    DATABASE_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32),
    // Public base URL of this API, used to build links in auth e-mails.
    BETTER_AUTH_URL: z.url(),
    // App deep-link schemes allowed as auth redirect targets
    // (e.g. "bibliobingo://", plus "exp://" while developing in Expo Go).
    TRUSTED_ORIGINS: commaList,
    // Browser origins allowed by CORS (the backoffice). The mobile app needs none.
    CORS_ORIGINS: commaList,
    // Unset in tests: e-mails then go to an in-memory outbox (see lib/email.ts).
    RESEND_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().min(1),
    // Sent by Vercel Schedules as "Authorization: Bearer <CRON_SECRET>".
    CRON_SECRET: z.string().min(16),
    SENTRY_DSN: z.string().optional(),
    // Unset in tests: Google Books is then skipped (its anonymous quota is zero).
    GOOGLE_BOOKS_KEY: z.string().optional(),
});

export type Env = z.infer<typeof schema>;

export const env: Env = schema.parse(process.env);
