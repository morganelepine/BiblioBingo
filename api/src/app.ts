import * as Sentry from "@sentry/node";
import cors from "cors";
import express from "express";
import { toNodeHandler } from "better-auth/node";
import { auth } from "./auth.js";
import { env } from "./env.js";
import { jsonReplacer } from "./lib/json.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import { requestLogger } from "./middleware/requestLogger.js";
import { routes } from "./routes/index.js";

Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.NODE_ENV,
    tracesSampleRate: 0,
});

export const app = express();

// Behind Vercel's proxy: req.ip must come from X-Forwarded-For (rate limits).
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.set("json replacer", jsonReplacer);

app.use(requestLogger);
app.use(cors({ origin: env.CORS_ORIGINS, credentials: true }));

// Better Auth parses its own bodies: mounted before express.json().
app.all("/api/auth/*splat", toNodeHandler(auth));

app.use(express.json({ limit: "100kb" }));

app.get("/health", (_req, res) => {
    res.json({ ok: true });
});

app.use(routes);

app.use(notFound);
app.use(errorHandler);

// Vercel's Express preset serves the default export of src/app.ts.
export default app;
