import type { Db } from "../db/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";

// Mirrors BadgeCriteria in the app's types/index.ts.
export type BadgeCriteria =
    | { metric: "books_read_count"; threshold: number }
    | { metric: "completed_bingos_count"; threshold: number }
    | { metric: "cover_theme_completions"; threshold: number }
    | { metric: "title_theme_completions"; threshold: number }
    | { metric: "grid_categories_covered"; threshold: number }
    | { metric: "grid_distinct_authors"; threshold: number }
    | { metric: "favorite_book_set" }
    | { metric: "friends_count"; threshold: number };

export type BadgeMetric = BadgeCriteria["metric"];

export type Badge = {
    id: string;
    code: string;
    label: string;
    description: string;
    icon: string | null;
    criteria: BadgeCriteria;
};

// A badge as the app displays it.
export const BADGE_SELECT = {
    id: true,
    code: true,
    label: true,
    description: true,
    icon: true,
    criteria: true,
} as const satisfies Prisma.BadgeSelect;

// A badge someone earned, as the profile screens list it.
export const USER_BADGE_SELECT = {
    id: true,
    earned_at: true,
    badge: { select: BADGE_SELECT },
} as const satisfies Prisma.UserBadgeSelect;

// Current value of each metric being evaluated. A metric left out is not evaluated;
// a threshold-less badge is earned as soon as its metric is passed.
export type MetricValues = Partial<Record<BadgeMetric, number>>;

function isEarned(criteria: BadgeCriteria, values: MetricValues): boolean {
    const value = values[criteria.metric];
    if (value === undefined) return false;
    return !("threshold" in criteria) || value >= criteria.threshold;
}

// Awards every badge the values now reach, and returns only the newly earned ones.
// The catalogue is small: read whole rather than filtered per metric.
// Already-earned badges are skipped by the (user_id, badge_id) unique index,
// which also settles concurrent evaluations.
export async function awardBadges(
    db: Db,
    userId: string,
    values: MetricValues,
): Promise<Badge[]> {
    const catalogue = (await db.badge.findMany({ select: BADGE_SELECT })) as Badge[];
    const earned = catalogue.filter((badge) =>
        isEarned(badge.criteria, values),
    );
    if (earned.length === 0) return [];

    const inserted = await db.userBadge.createManyAndReturn({
        data: earned.map((badge) => ({ user_id: userId, badge_id: badge.id })),
        skipDuplicates: true,
        select: { badge_id: true },
    });
    const newIds = new Set(inserted.map((row) => row.badge_id));
    return earned.filter((badge) => newIds.has(badge.id));
}
