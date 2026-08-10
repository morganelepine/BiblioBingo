import { serviceRoleClient, verifyCaller } from "../_shared/auth.ts";
import { captureError } from "../_shared/sentry.ts";
import { grantThematicBingoJoker } from "../_shared/grantThematicBingoJoker.ts";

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

        await grantThematicBingoJoker(
            serviceRoleClient(),
            caller.userId,
            userBingoId,
        );
        return new Response(null, { status: 204 });
    } catch (error) {
        console.error("grant-thematic-bingo-joker failed:", error);
        await captureError(error, { function: "grant-thematic-bingo-joker" });
        return new Response(JSON.stringify({ error: "Internal error" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }
});
