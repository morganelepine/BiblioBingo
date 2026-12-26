// Keys shared across hook files; kept here so the hooks needn't import each other.
export const BINGO_QUERY_KEY = ["bingos"] as const;
export const PROFILE_QUERY_KEY = ["profile"] as const;
export const BOOKS_QUERY_KEY = ["books"] as const;
export const USER_BOOKS_QUERY_KEY = ["user_books"] as const;
export const CATALOGUE_BOOK_QUERY_KEY = ["catalogue", "book"] as const;
export const READING_STREAK_QUERY_KEY = ["reading_streak"] as const;
export const READING_MONTH_QUERY_KEY = ["reading_month"] as const;
export const READ_GENRES_QUERY_KEY = ["read_genres"] as const;
export const READING_TIMER_QUERY_KEY = ["reading_timer"] as const;
export const READING_SESSION_STATS_QUERY_KEY = ["reading_session_stats"] as const;
