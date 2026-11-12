// Thrown for every rejection the client should see as a 4xx with a specific message
// as opposed to an unexpected error, which becomes a 500 and goes to Sentry.
export class HttpError extends Error {
    constructor(
        readonly status: number,
        message: string,
    ) {
        super(message);
    }
}
