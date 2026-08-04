import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { assertEquals } from "jsr:@std/assert@1";
import { evaluateFriendshipBadge } from "./evaluateFriendshipBadge.ts";
import { createTestUser, getLocalServiceClient } from "./testSupport.ts";

// Relies on the real "club-lecture" badge seeded by schema.sql
// (criteria: {"metric": "friends_count", "threshold": 1}).

async function withAcceptedFriendship(
    fn: (
        db: SupabaseClient,
        friendshipId: string,
        requesterId: string,
        addresseeId: string,
    ) => Promise<void>,
    status: "accepted" | "pending" = "accepted",
): Promise<void> {
    const db = getLocalServiceClient();
    const requester = await createTestUser(db);
    const addressee = await createTestUser(db);
    try {
        const { data, error } = await db
            .from("friendships")
            .insert({
                requester_id: requester.userId,
                addressee_id: addressee.userId,
                status,
            })
            .select("id")
            .single();
        if (error) throw error;

        await fn(db, data.id as string, requester.userId, addressee.userId);
    } finally {
        await requester.cleanup();
        await addressee.cleanup();
    }
}

Deno.test("awards nothing when the friendship isn't accepted", () =>
    withAcceptedFriendship(async (db, friendshipId, requesterId) => {
        const result = await evaluateFriendshipBadge(
            db,
            friendshipId,
            requesterId,
        );
        assertEquals(result, []);
    }, "pending"),
);

Deno.test("awards nothing when the caller isn't part of the friendship", () =>
    withAcceptedFriendship(async (db, friendshipId) => {
        const outsider = await createTestUser(db);
        try {
            const result = await evaluateFriendshipBadge(
                db,
                friendshipId,
                outsider.userId,
            );
            assertEquals(result, []);
        } finally {
            await outsider.cleanup();
        }
    }),
);

Deno.test(
    "awards club-lecture to the caller on their first accepted friendship",
    () =>
        withAcceptedFriendship(async (db, friendshipId, requesterId) => {
            const result = await evaluateFriendshipBadge(
                db,
                friendshipId,
                requesterId,
            );
            assertEquals(
                result.some((b) => b.code === "club-lecture"),
                true,
            );
        }),
);

Deno.test(
    "also awards the other side, without reporting it back to the caller",
    () =>
        withAcceptedFriendship(
            async (db, friendshipId, requesterId, addresseeId) => {
                const result = await evaluateFriendshipBadge(
                    db,
                    friendshipId,
                    requesterId,
                );
                assertEquals(
                    result.some((b) => b.code === "club-lecture"),
                    true,
                );

                const { data: addresseeBadges, error } = await db
                    .from("user_badges")
                    .select("badge:badges(code)") // { "badge": { "code": "club-lecture" } }
                    .eq("user_id", addresseeId);
                if (error) throw error;
                const codes = (addresseeBadges ?? []).map(
                    (row) => (row.badge as unknown as { code: string }).code,
                );
                assertEquals(codes.includes("club-lecture"), true);
            },
        ),
);

Deno.test("does not re-award a badge already earned", () =>
    withAcceptedFriendship(async (db, friendshipId, requesterId) => {
        await evaluateFriendshipBadge(db, friendshipId, requesterId);
        const second = await evaluateFriendshipBadge(
            db,
            friendshipId,
            requesterId,
        );
        assertEquals(second, []);
    }),
);
