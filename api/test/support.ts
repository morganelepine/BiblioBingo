import { randomUUID } from "node:crypto";
import request from "supertest";
import { app } from "../src/app.js";
import { prisma } from "../src/db/prisma.js";
import { outbox } from "../src/lib/email.js";

export const ORIGIN = "http://localhost:3999";
export const PASSWORD = "un-mot-de-passe-de-test";

export function testEmail(): string {
    return `test-${randomUUID()}@example.com`;
}

export function signUp(email: string) {
    return request(app)
        .post("/api/auth/sign-up/email")
        .set("Origin", ORIGIN)
        .send({ email, password: PASSWORD, name: "Test" });
}

// `client` can be a request.agent(app), which then keeps the session cookie.
export function signIn(
    email: string,
    password = PASSWORD,
    client: { post(url: string): request.Test } = request(app),
) {
    return client
        .post("/api/auth/sign-in/email")
        .set("Origin", ORIGIN)
        .send({ email, password });
}

export function lastEmailTo(to: string) {
    const email = outbox.findLast((message) => message.to === to);
    if (!email) throw new Error(`No e-mail sent to ${to}`);
    return email;
}

// The link Better Auth put in the e-mail, as a path supertest can request.
export function linkPath(text: string): string {
    const url = /https?:\/\/\S+/.exec(text)?.[0];
    if (!url) throw new Error("No link in e-mail");
    const { pathname, search } = new URL(url);
    return pathname + search;
}

// Signs up, clicks the verification link, signs in: returns the session
// cookie and the user id. Deleting the user cascades to all their rows.
export async function createVerifiedUser(): Promise<{
    userId: string;
    cookie: string;
    cleanup: () => Promise<void>;
}> {
    const email = testEmail();
    await signUp(email).expect(200);
    await request(app).get(linkPath(lastEmailTo(email).text));

    const res = await signIn(email).expect(200);
    const cookie = [res.headers["set-cookie"] ?? []].flat().join("; ");
    const userId = (res.body as { user: { id: string } }).user.id;

    return {
        userId,
        cookie,
        cleanup: async () => {
            await prisma.user.delete({ where: { id: userId } });
        },
    };
}
