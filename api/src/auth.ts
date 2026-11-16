import { randomUUID } from "node:crypto";
import { expo } from "@better-auth/expo";
import bcrypt from "bcryptjs";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { prisma } from "./db/prisma.js";
import { env } from "./env.js";
import {
    existingAccountEmail,
    resetPasswordEmail,
    sendEmail,
    verificationEmail,
} from "./lib/email.js";
import { createProfileForNewUser } from "./services/createProfileForNewUser.js";
import { grantStartingCards } from "./services/startingCards.js";

// Accounts migrated from Supabase keep their bcrypt hash ("$2a$…"),
// so they can sign in with their current password; anything else is Better Auth's scrypt.
async function verifyAnyPassword({
    hash,
    password,
}: {
    hash: string;
    password: string;
}) {
    if (hash.startsWith("$2")) return bcrypt.compare(password, hash);
    return verifyPassword({ hash, password });
}

export const auth = betterAuth({
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: prismaAdapter(prisma, {
        provider: "postgresql",
        transaction: true,
    }),
    trustedOrigins: env.TRUSTED_ORIGINS,
    plugins: [expo()],
    advanced: {
        // uuid ids, like the Supabase ids carried over by the data migration.
        // Generated here: "uuid" would leave it to a column default the auth tables don't have.
        database: { generateId: () => randomUUID() },
    },
    emailAndPassword: {
        enabled: true,
        requireEmailVerification: true,
        // Same rule as the current app screens.
        minPasswordLength: 10,
        revokeSessionsOnPasswordReset: true,
        password: { hash: hashPassword, verify: verifyAnyPassword },
        sendResetPassword: async ({ user, url }) => {
            await sendEmail(resetPasswordEmail(user.email, url));
        },
        // Sign-up answers "check your e-mails" whether the address is taken or not
        // (required verification): this e-mail is what the account owner gets.
        onExistingUserSignUp: async ({ user }) => {
            await sendEmail(existingAccountEmail(user.email, user.emailVerified));
        },
    },
    emailVerification: {
        sendOnSignUp: true,
        autoSignInAfterVerification: true,
        sendVerificationEmail: async ({ user, url }) => {
            await sendEmail(verificationEmail(user.email, url));
        },
    },
    rateLimit: {
        enabled: env.NODE_ENV !== "test",
        // Serverless instances share nothing in memory.
        storage: "database",
        modelName: "rateLimit",
    },
    databaseHooks: {
        user: {
            create: {
                after: async (user) => {
                    await createProfileForNewUser(prisma, user.id);
                    await grantStartingCards(prisma, user.id);
                },
            },
        },
    },
});

export type AuthUser = typeof auth.$Infer.Session.user;
