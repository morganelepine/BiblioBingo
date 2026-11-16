import { authClient } from "./authClient";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "";

export const isApiConfigured = Boolean(API_URL);

if (__DEV__ && !API_URL) {
    console.warn(
        "[BiblioBingo] Missing EXPO_PUBLIC_API_URL: copy it from .env.example into .env.",
    );
}

// Carries the HTTP status so hooks branch on it (409 = conflict, 404 = not yours…)
// instead of on message text.
export class ApiError extends Error {
    constructor(
        readonly status: number,
        message: string,
    ) {
        super(message);
        this.name = "ApiError";
    }
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

let signingOut: Promise<unknown> | null = null;

// The server no longer knows this session (expired, revoked, account deleted):
// drop it locally so useAuth sends the user back to the login screen.
// Shared promise: parallel queries failing together sign out once.
function dropLocalSession() {
    signingOut ??= authClient.signOut().finally(() => {
        signingOut = null;
    });
}

export async function api<T>(
    method: Method,
    path: string,
    body?: unknown,
): Promise<T> {
    const cookie = await authClient.getCookie();
    const response = await fetch(`${API_URL}${path}`, {
        method,
        headers: {
            ...(cookie ? { Cookie: cookie } : {}),
            ...(body === undefined
                ? {}
                : { "Content-Type": "application/json" }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        // The cookie is set by hand above; the native cookie jar must not add its own.
        credentials: "omit",
    });

    if (!response.ok) {
        if (response.status === 401 && cookie) dropLocalSession();
        const payload: { error?: string } | null = await response
            .json()
            .catch(() => null);
        throw new ApiError(
            response.status,
            payload?.error ?? `HTTP ${response.status}`,
        );
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
}
