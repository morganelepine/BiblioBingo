import { API_URL } from "./apiUrl";
import { authClient } from "./authClient";

// Above the API's slowest answers (cold start, book sources).
const TIMEOUT_MS = 15_000;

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

/** No answer in time: the request may still have gone through. */
export class ApiTimeoutError extends Error {
    constructor() {
        super(`No answer within ${TIMEOUT_MS / 1000} s`);
        this.name = "ApiTimeoutError";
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
    // React Native has no AbortSignal.timeout().
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
        return await send<T>(method, path, body, cookie, controller.signal);
    } catch (error) {
        if (controller.signal.aborted && !(error instanceof ApiError)) {
            throw new ApiTimeoutError();
        }
        throw error;
    } finally {
        clearTimeout(timer);
    }
}

async function send<T>(
    method: Method,
    path: string,
    body: unknown,
    cookie: string,
    signal: AbortSignal,
): Promise<T> {
    const response = await fetch(`${API_URL}${path}`, {
        method,
        signal,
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
