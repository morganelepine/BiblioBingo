import * as Sentry from "@sentry/react-native";

/** Drop-in replacement for `console.error(message, error)` that also reports to Sentry. */
export function reportError(message: string, error: unknown) {
    console.error(message, error);
    Sentry.captureException(error, { extra: { message } });
}
