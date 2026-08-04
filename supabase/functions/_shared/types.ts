// Mirrors Badge/BadgeCriteria from APP/types/index.ts.
// Duplicated on purpose: Edge Functions deploy as an isolated Deno bundle,
// so this can't safely import across the app/functions boundary.
export type BadgeCriteria =
    | { metric: "books_read_count"; threshold: number }
    | { metric: "completed_bingos_count"; threshold: number }
    | { metric: "cover_theme_completions"; threshold: number }
    | { metric: "title_theme_completions"; threshold: number }
    | { metric: "grid_categories_covered"; threshold: number }
    | { metric: "grid_distinct_authors"; threshold: number }
    | { metric: "favorite_book_set" }
    | { metric: "friends_count"; threshold: number };

export type Badge = {
    id: string;
    code: string;
    label: string;
    description: string;
    icon: string | null;
    criteria: BadgeCriteria;
};
