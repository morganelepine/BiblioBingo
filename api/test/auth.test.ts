import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import {
    lastEmailTo,
    linkPath,
    ORIGIN,
    PASSWORD,
    signIn,
    signUp,
    testEmail,
} from "./support.js";

const createdEmails: string[] = [];
function newEmail() {
    const email = testEmail();
    createdEmails.push(email);
    return email;
}
afterEach(async () => {
    await prisma.user.deleteMany({
        where: { email: { in: createdEmails.splice(0) } },
    });
});

describe("sign-up", () => {
    it("sends a French verification e-mail and blocks sign-in until verified", async () => {
        const email = newEmail();
        await signUp(email).expect(200);

        const message = lastEmailTo(email);
        expect(message.subject).toBe("Confirme ton adresse e-mail BiblioBingo");
        expect(message.text).toContain("Confirmer mon adresse");

        await signIn(email).expect(403);

        await request(app).get(linkPath(message.text));
        await signIn(email).expect(200);
    });

    it("e-mails a fresh link back to the app on request, without revealing unknown addresses", async () => {
        const email = newEmail();
        await signUp(email).expect(200);
        const firstLink = linkPath(lastEmailTo(email).text);
        await signIn(email).expect(403);

        // What the app calls after that 403.
        const resend = (to: string) =>
            request(app)
                .post("/api/auth/send-verification-email")
                .set("Origin", ORIGIN)
                .send({ email: to, callbackURL: "bibliobingo://login" })
                .expect(200);
        await resend(email);
        const freshLink = linkPath(lastEmailTo(email).text);
        expect(freshLink).not.toBe(firstLink);
        expect(freshLink).toContain(encodeURIComponent("bibliobingo://login"));

        const unknown = testEmail();
        await resend(unknown);
        expect(() => lastEmailTo(unknown)).toThrow();

        await request(app).get(freshLink);
        await signIn(email).expect(200);
    });

    it("answers a taken address like a new one, and e-mails its owner instead", async () => {
        const email = newEmail();
        const first = await signUp(email).expect(200);
        await request(app).get(linkPath(lastEmailTo(email).text));

        const second = await signUp(email).expect(200);
        expect(Object.keys(second.body).sort()).toEqual(
            Object.keys(first.body).sort(),
        );
        const message = lastEmailTo(email);
        expect(message.subject).toBe("Tu as déjà un compte BiblioBingo");
        expect(message.text).toContain("mot de passe habituel");
        expect(await prisma.user.count({ where: { email } })).toBe(1);
    });

    it("creates the profile on sign-up", async () => {
        const email = newEmail();
        const res = await signUp(email).expect(200);
        const userId = (res.body as { user: { id: string } }).user.id;

        expect(
            await prisma.profile.findUnique({ where: { id: userId } }),
        ).not.toBeNull();
    });
});

describe("password reset", () => {
    it("e-mails a link that lets the user choose a new password", async () => {
        const email = newEmail();
        await signUp(email).expect(200);
        await request(app).get(linkPath(lastEmailTo(email).text));

        await request(app)
            .post("/api/auth/request-password-reset")
            .set("Origin", ORIGIN)
            .send({ email, redirectTo: "bibliobingo://reset-password" })
            .expect(200);

        const message = lastEmailTo(email);
        expect(message.subject).toBe(
            "Choisis un nouveau mot de passe BiblioBingo",
        );

        // The link redirects to the app's deep link with the token in its query.
        const redirect = await request(app)
            .get(linkPath(message.text))
            .expect(302);
        const token = new URL(
            redirect.headers.location as string,
        ).searchParams.get("token");
        expect(token).toBeTruthy();

        await request(app)
            .post("/api/auth/reset-password")
            .set("Origin", ORIGIN)
            .send({ token, newPassword: "un-tout-nouveau-mot-de-passe" })
            .expect(200);

        await signIn(email).expect(401);
        await signIn(email, "un-tout-nouveau-mot-de-passe").expect(200);
    });
});

describe("accounts migrated from Supabase", () => {
    it("sign in with their existing bcrypt hash", async () => {
        const email = newEmail();
        const id = randomUUID();
        await prisma.user.create({
            data: {
                id,
                email,
                name: "",
                emailVerified: true,
                accounts: {
                    create: {
                        id: randomUUID(),
                        accountId: id,
                        providerId: "credential",
                        password: await bcrypt.hash(PASSWORD, 10),
                    },
                },
            },
        });

        await signIn(email).expect(200);
        await signIn(email, "pas-le-bon-mot-de-passe").expect(401);
    });
});
