import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { awardBadgesForMetric } from "./awardBadgesForMetric.ts";
import type { Badge } from "./types.ts";

// Returns the friendship row if it exists and is accepted, otherwise null
async function getAcceptedFriendship(db: SupabaseClient, friendshipId: string) {
    const { data, error } = await db
        .from("friendships")
        .select("requester_id, addressee_id")
        .eq("id", friendshipId)
        .eq("status", "accepted")
        .maybeSingle();
    if (error) throw error;
    return data;
}

// Returns the number of accepted friendships for a given user
async function getFriendsCount(
    db: SupabaseClient,
    userId: string,
): Promise<number> {
    const { count: asRequester, error: requesterError } = await db
        .from("friendships")
        .select("id", { count: "exact", head: true })
        .eq("status", "accepted")
        .eq("requester_id", userId);
    if (requesterError) throw requesterError;

    const { count: asAddressee, error: addresseeError } = await db
        .from("friendships")
        .select("id", { count: "exact", head: true })
        .eq("status", "accepted")
        .eq("addressee_id", userId);
    if (addresseeError) throw addresseeError;

    return (asRequester ?? 0) + (asAddressee ?? 0);
}

// Mirrors evaluate_friendship_badge(p_friendship_id):
// re-reads the friendship row itself (never trusts the caller's word that it's accepted),
// and only proceeds if the caller is actually one of its two members.
// Awards run for BOTH sides of the friendship (either could have just unlocked "club-lecture"),
// but the returned Badge[] only ever reflects the caller's own new badges —
// the other side's award still happens, it's just not surfaced to this caller.
export async function evaluateFriendshipBadge(
    db: SupabaseClient,
    friendshipId: string,
    callerId: string,
): Promise<Badge[]> {
    const friendship = await getAcceptedFriendship(db, friendshipId);
    if (!friendship) return [];
    if (
        callerId !== friendship.requester_id &&
        callerId !== friendship.addressee_id
    ) {
        return [];
    }

    let callerNewBadges: Badge[] = [];
    for (const uid of [friendship.requester_id, friendship.addressee_id]) {
        const friendsCount = await getFriendsCount(db, uid);
        const newBadges = await awardBadgesForMetric(
            db,
            uid,
            "friends_count",
            friendsCount,
        );
        if (uid === callerId) callerNewBadges = newBadges;
    }
    return callerNewBadges;
}
