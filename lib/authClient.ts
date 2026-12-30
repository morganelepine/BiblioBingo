import { expoClient } from "@better-auth/expo/client";
import { createAuthClient } from "better-auth/react";
import * as SecureStore from "expo-secure-store";
import { API_URL } from "./apiUrl";

// Better Auth is served by the Express API under /api/auth. The session cookie
// lives in SecureStore; the deep-link scheme comes from app.config.js.
export const authClient = createAuthClient({
    baseURL: API_URL,
    plugins: [
        expoClient({ storagePrefix: "bibliobingo", storage: SecureStore }),
    ],
});
