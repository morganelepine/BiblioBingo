import { serviceRoleClient, verifyCaller } from "../_shared/auth.ts";
import { captureError } from "../_shared/sentry.ts";
import {
    playFlashbackCard,
    PlayFlashbackCardError,
} from "../_shared/playFlashbackCard.ts";

Deno.serve(async (req) => {
    const caller = await verifyCaller(req);
    if (caller.errorResponse) return caller.errorResponse;

    try {
        const { userBookId, userBingoId, position } = await req.json();
        if (
            typeof userBookId !== "string" ||
            typeof userBingoId !== "string" ||
            !Number.isInteger(position)
        ) {
            return new Response(
                JSON.stringify({ error: "Missing userBookId, userBingoId or position" }),
                { status: 400, headers: { "Content-Type": "application/json" } },
            );
        }

        const cellId = await playFlashbackCard(
            serviceRoleClient(),
            caller.userId,
            { userBookId, userBingoId, position },
        );
        return new Response(JSON.stringify({ cellId }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
        });
    } catch (error) {
        if (error instanceof PlayFlashbackCardError) {
            return new Response(JSON.stringify({ error: error.message }), {
                status: 400,
                headers: { "Content-Type": "application/json" },
            });
        }
        console.error("play-flashback-card failed:", error);
        await captureError(error, { function: "play-flashback-card" });
        return new Response(JSON.stringify({ error: "Internal error" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }
});
