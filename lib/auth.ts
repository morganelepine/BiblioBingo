import * as Linking from "expo-linking";
import { authClient } from "./authClient";

// Better Auth answers { data, error } instead of throwing: rethrown as this,
// keyed by its stable error code rather than by message text.
export class AuthError extends Error {
    constructor(
        readonly code: string | undefined,
        readonly status: number,
        message: string,
    ) {
        super(message);
        this.name = "AuthError";
    }
}

type AuthResult<T> = {
    data: T | null;
    error: { code?: string; message?: string; status: number } | null;
};

function unwrap<T>({ data, error }: AuthResult<T>): T {
    if (error) {
        throw new AuthError(
            error.code,
            error.status,
            error.message ?? `HTTP ${error.status}`,
        );
    }
    return data as T;
}

const AUTH_ERROR_MESSAGES: Record<string, string> = {
    INVALID_EMAIL_OR_PASSWORD: "Adresse e-mail ou mot de passe incorrect.",
    EMAIL_NOT_VERIFIED:
        "Confirme d'abord ton adresse e-mail : on vient de t'envoyer un nouveau lien.",
    INVALID_EMAIL: "Cette adresse e-mail n'a pas l'air valide.",
    PASSWORD_TOO_SHORT: "Le mot de passe doit contenir au moins 10 caractères.",
    PASSWORD_TOO_LONG: "Ce mot de passe est trop long.",
    INVALID_TOKEN: "Ce lien n'est plus valide. Demandes-en un nouveau.",
    TOKEN_EXPIRED: "Ce lien n'est plus valide. Demandes-en un nouveau.",
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
        "Un compte existe déjà avec cette adresse e-mail.",
};

export function translateAuthError(error: unknown): string {
    if (error instanceof AuthError) {
        if (error.status === 429) {
            return "Trop de tentatives d'un coup. Réessaie dans quelques minutes.";
        }
        const message = error.code && AUTH_ERROR_MESSAGES[error.code];
        if (message) return message;
    }
    if (error instanceof TypeError) {
        return "Impossible de joindre le serveur. Vérifie ta connexion internet.";
    }
    return "Oups, quelque chose s'est mal passé. Réessaie dans un instant.";
}

// Where the e-mail links bring the user back in the app.
const LOGIN_URL = Linking.createURL("login");
const RESET_PASSWORD_URL = Linking.createURL("reset-password");

export async function signInWithEmail(email: string, password: string) {
    // No callbackURL here: with one, the server answers `redirect: true` and the
    // Expo client opens a browser as for a social sign-in.
    const result = await authClient.signIn.email({ email, password });
    if (result.error?.code === "EMAIL_NOT_VERIFIED") {
        // The first link may have expired or got lost: send a fresh one.
        await authClient
            .sendVerificationEmail({ email, callbackURL: LOGIN_URL })
            .catch(() => undefined);
    }
    return unwrap(result);
}

export async function signUpWithEmail(email: string, password: string) {
    // Better Auth requires a name; the app only knows users by their username.
    return unwrap(
        await authClient.signUp.email({
            email,
            password,
            name: "",
            callbackURL: LOGIN_URL,
        }),
    );
}

export async function requestPasswordReset(email: string) {
    unwrap(
        await authClient.requestPasswordReset({
            email,
            redirectTo: RESET_PASSWORD_URL,
        }),
    );
}

// The token comes from the e-mail link, through the reset-password deep link.
export async function resetPassword(token: string, newPassword: string) {
    unwrap(await authClient.resetPassword({ token, newPassword }));
}

// Never fails: the Expo client drops the local session before calling the
// server, so an unreachable server or an already-deleted account still signs out.
export async function signOut() {
    await authClient.signOut().catch(() => undefined);
}
