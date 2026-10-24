import { serviceRoleClient, verifyCaller } from "../_shared/auth.ts";
import { captureError } from "../_shared/sentry.ts";
import {
    extendExpiredBingo,
    ExtendExpiredBingoError,
} from "../_shared/extendExpiredBingo.ts";

Deno.serve(async (req) => {
    const caller = await verifyCaller(req);
    if (caller.errorResponse) return caller.errorResponse;

    try {
        const { userBingoId } = await req.json();
        if (typeof userBingoId !== "string") {
            return new Response(
                JSON.stringify({ error: "Missing userBingoId" }),
                { status: 400, headers: { "Content-Type": "application/json" } },
            );
        }

        const extendedUntil = await extendExpiredBingo(
            serviceRoleClient(),
            caller.userId,
            userBingoId,
        );
        return new Response(JSON.stringify({ extendedUntil }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
        });
    } catch (error) {
        if (error instanceof ExtendExpiredBingoError) {
            return new Response(JSON.stringify({ error: error.message }), {
                status: 400,
                headers: { "Content-Type": "application/json" },
            });
        }
        console.error("extend-expired-bingo failed:", error);
        await captureError(error, { function: "extend-expired-bingo" });
        return new Response(JSON.stringify({ error: "Internal error" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }
});
