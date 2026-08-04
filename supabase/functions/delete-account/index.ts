import { serviceRoleClient, verifyCaller } from "../_shared/auth.ts";
import { captureError } from "../_shared/sentry.ts";

Deno.serve(async (req) => {
    const caller = await verifyCaller(req);
    if (caller.errorResponse) return caller.errorResponse;

    try {
        // profiles/user_bingos/user_bingo_cells/user_books/user_badges/friendships
        // all have `on delete cascade` foreign keys onto auth.users,
        // so deleting the auth user removes the rest (see schema.sql).
        const { error } = await serviceRoleClient().auth.admin.deleteUser(
            caller.userId,
        );
        if (error) throw error;

        return new Response(null, { status: 204 });
    } catch (error) {
        console.error("delete-account failed:", error);
        await captureError(error, { function: "delete-account" });
        return new Response(JSON.stringify({ error: "Internal error" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }
});
