import type { Db } from "../db/prisma.js";
import { Prisma } from "../generated/prisma/client.js";
import { HttpError } from "../lib/httpError.js";
import { awardBadges, type Badge } from "./badges.js";

export type FriendshipStatus = "pending" | "accepted";

const between = (a: string, b: string) => ({
    OR: [
        { requester_id: a, addressee_id: b },
        { requester_id: b, addressee_id: a },
    ],
});

// The link between two users, in either direction, or null.
export async function friendshipStatus(
    db: Db,
    userId: string,
    otherId: string,
): Promise<FriendshipStatus | null> {
    const friendship = await db.friendship.findFirst({
        where: between(userId, otherId),
        select: { status: true },
    });
    return (friendship?.status as FriendshipStatus | undefined) ?? null;
}

// Guards every friend-facing read. 404 rather than 403, so a stranger can't
// tell a private profile from a missing one.
export async function assertFriendship(
    db: Db,
    callerId: string,
    otherId: string,
    allowed: readonly FriendshipStatus[] = ["accepted"],
): Promise<void> {
    const status = await friendshipStatus(db, callerId, otherId);
    if (!status || !allowed.includes(status))
        throw new HttpError(404, "Not found");
}

// The caller's friendships, shaped for the friends screen: the other person
// and which way the request went. Profiles without a username are hidden.
export async function listFriendships(db: Db, userId: string) {
    const rows = await db.friendship.findMany({
        where: { OR: [{ requester_id: userId }, { addressee_id: userId }] },
        orderBy: { created_at: "desc" },
        select: {
            id: true,
            status: true,
            created_at: true,
            requester_id: true,
            requester: { select: { id: true, username: true } },
            addressee: { select: { id: true, username: true } },
        },
    });
    return rows.flatMap((row) => {
        const outgoing = row.requester_id === userId;
        const other = outgoing ? row.addressee : row.requester;
        if (!other.username) return [];
        return [
            {
                id: row.id,
                status: row.status,
                created_at: row.created_at,
                direction: outgoing ? "outgoing" : "incoming",
                profile: { id: other.id, username: other.username },
            },
        ];
    });
}

// Always a pending request from the caller: the status is never client-supplied.
export async function sendFriendRequest(
    db: Db,
    requesterId: string,
    addresseeId: string,
): Promise<{ id: string }> {
    if (requesterId === addresseeId)
        throw new HttpError(400, "Cannot befriend yourself");
    const addressee = await db.profile.findUnique({
        where: { id: addresseeId },
        select: { username: true },
    });
    if (!addressee?.username) throw new HttpError(404, "Not found");

    try {
        return await db.friendship.create({
            data: { requester_id: requesterId, addressee_id: addresseeId },
            select: { id: true },
        });
    } catch (error) {
        // The unordered-pair unique index: a link already exists, either way.
        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {
            throw new HttpError(409, "Friendship already exists");
        }
        throw error;
    }
}

// Only the addressee can accept, and only a pending request.
export async function acceptFriendRequest(
    db: Db,
    friendshipId: string,
    callerId: string,
): Promise<void> {
    const { count } = await db.friendship.updateMany({
        where: { id: friendshipId, addressee_id: callerId, status: "pending" },
        data: { status: "accepted" },
    });
    if (count === 0) throw new HttpError(404, "Not found");
}

// Declining a request, cancelling one, or unfriending: either side may.
export async function deleteFriendship(
    db: Db,
    friendshipId: string,
    callerId: string,
): Promise<void> {
    const { count } = await db.friendship.deleteMany({
        where: {
            id: friendshipId,
            OR: [{ requester_id: callerId }, { addressee_id: callerId }],
        },
    });
    if (count === 0) throw new HttpError(404, "Not found");
}

const SEARCH_LIMIT = 20;

// Other users whose username contains `query`, case-insensitive.
// Prisma passes `contains` to ILIKE unescaped: "__" would match every username.
export function searchProfiles(db: Db, callerId: string, query: string) {
    const literal = query.replace(/[\\%_]/g, String.raw`\$&`);
    return db.profile.findMany({
        where: {
            id: { not: callerId },
            username: { contains: literal, mode: "insensitive" },
        },
        orderBy: { username: "asc" },
        take: SEARCH_LIMIT,
        select: { id: true, username: true },
    });
}

async function countFriends(db: Db, userId: string): Promise<number> {
    return db.friendship.count({
        where: {
            status: "accepted",
            OR: [{ requester_id: userId }, { addressee_id: userId }],
        },
    });
}

// After a friendship was accepted: both sides may have reached a friends_count threshold,
// but only the caller's new badges are returned.
export async function evaluateFriendshipBadge(
    db: Db,
    friendshipId: string,
    callerId: string,
): Promise<Badge[]> {
    const friendship = await db.friendship.findFirst({
        where: {
            id: friendshipId,
            status: "accepted",
            OR: [{ requester_id: callerId }, { addressee_id: callerId }],
        },
        select: { requester_id: true, addressee_id: true },
    });
    if (!friendship) throw new HttpError(404, "Not found");

    const [callerBadges] = await Promise.all(
        [
            callerId,
            friendship.requester_id === callerId
                ? friendship.addressee_id
                : friendship.requester_id,
        ].map(async (userId) =>
            awardBadges(db, userId, {
                friends_count: await countFriends(db, userId),
            }),
        ),
    );
    return callerBadges!;
}
