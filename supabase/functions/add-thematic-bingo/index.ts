import { serviceRoleClient, verifyCaller } from "../_shared/auth.ts";
import { captureError } from "../_shared/sentry.ts";
import {
    addThematicBingo,
    AddThematicBingoError,
} from "../_shared/addThematicBingo.ts";

Deno.serve(async (req) => {
    const caller = await verifyCaller(req);
    if (caller.errorResponse) return caller.errorResponse;

    try {
        const { templateId, useGridCard } = await req.json();
        if (typeof templateId !== "string") {
            return new Response(
                JSON.stringify({ error: "Missing templateId" }),
                { status: 400, headers: { "Content-Type": "application/json" } },
            );
        }

        const bingoId = await addThematicBingo(
            serviceRoleClient(),
            caller.userId,
            templateId,
            useGridCard === true,
        );
        return new Response(JSON.stringify({ id: bingoId }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
        });
    } catch (error) {
        if (error instanceof AddThematicBingoError) {
            return new Response(JSON.stringify({ error: error.message }), {
                status: 400,
                headers: { "Content-Type": "application/json" },
            });
        }
        console.error("add-thematic-bingo failed:", error);
        await captureError(error, { function: "add-thematic-bingo" });
        return new Response(JSON.stringify({ error: "Internal error" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }
});
