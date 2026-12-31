export type GridSize = 3 | 6 | 9 | 12 | 24 | 26 | 36 | 48 | 60;

export type ThemeCategory =
    | "author"
    | "title"
    | "cover"
    | "genre"
    | "theme"
    | "reading";

export type ThemePeriod = "spring" | "summer" | "autumn" | "winter";

/** "custom": made by its owner, from the catalogue's themes. */
export type BingoKind = "constant" | "thematic" | "custom";

export type Theme = {
    id: string;
    label: string;
    category: ThemeCategory;
    periods?: ThemePeriod[] | null;
    recommended_book_title?: string | null;
    recommended_book_author?: string | null;
};

export type Bingo = {
    id: string;
    user_id: string;
    template_id: string;
    title: string;
    grid_size: GridSize;
    kind: BingoKind;
    cells: BingoCell[];
    valid_from?: string;
    /** Empty on a custom grid without an end date. */
    valid_until?: string;
    extended_until?: string;
    created_at: string;
    updated_at?: string;
};

export type CellCompletionSource = "joker";

export type BingoCell = {
    /** null until the cell gets a row (a book, a joker or a suggestion). */
    id: string | null;
    user_bingo_id: string;
    position: number;
    theme_id: string;
    theme?: Theme;
    completed: boolean;
    completion_source?: CellCompletionSource;
    /** The catalogue edition, when the book was picked from a search. */
    book_id?: string;
    book_title?: string;
    book_author?: string;
    book_rating?: number;
    book_note?: string;
    cover_url?: string;
    read_at?: string;
    suggested_book_id?: string;
    suggested_book_title?: string;
    suggested_book_author?: string;
    suggested_cover_url?: string;
    updated_at?: string;
};

export type BookEntry = {
    user_bingo_cell_id: string;
    user_bingo_id: string;
    user_bingo_title: string;
    book_id?: string;
    book_title: string;
    book_author?: string;
    book_rating?: number;
    book_note?: string;
    cover_url?: string;
    read_at?: string;
    theme_label?: string;
    theme_category?: ThemeCategory;
    book?: { page_count: number | null; work_id?: string } | null;
};

export type UserBookStatus = "read" | "idea" | "reading";

/** Pages logged each day of a month (days with a check-in only). */
export type ReadingMonth = {
    days: {
        day: string;
        pages: number;
        /** The last book noted that day. */
        book_title: string | null;
        cover_url: string | null;
        /** Each book's share of the day's pages. */
        books: { book_title: string; pages: number }[];
        /** A forgotten day, logged afterwards: not in the streak. */
        added_later: boolean;
    }[];
    pages: number;
};

/** A genre of the catalogue books read: each work counts once. */
export type GenreCount = { code: string; label: string; count: number };

/** Consecutive days checked in as read; `current` survives until today ends. */
export type ReadingStreak = {
    current: number;
    best: number;
    read_today: boolean;
};

export type UserBook = {
    id: string;
    status: UserBookStatus;
    book_id?: string;
    book_title: string;
    book_author?: string;
    book_rating?: number;
    book_note?: string;
    cover_url?: string;
    read_at?: string;
    /** Progress of the book in progress; page_total may be unknown. */
    current_page?: number | null;
    page_total?: number | null;
    started_at?: string | null;
    /** The edition's length, when the book is in the catalogue. */
    book?: { page_count: number | null; work_id?: string } | null;
    linked_cell_id?: string;
    created_at: string;
};

export type FavoriteBook = {
    book_title: string;
    book_author: string;
};

export type Profile = {
    id: string;
    username?: string;
    is_admin?: boolean;
    main_grid_size?: GridSize;
    main_user_bingo_id?: string;
    favorite_book_title?: string;
    favorite_book_author?: string;
    notifications_enabled?: boolean;
    review_prompt_responded_at?: string;
    review_prompt_liked?: boolean;
};

export type FriendshipStatus = "pending" | "accepted" | "rejected";

export type PublicProfile = {
    id: string;
    username: string;
};

export type Friend = {
    friendshipId: string;
    profile: PublicProfile;
};

export type FriendRequest = {
    id: string;
    status: FriendshipStatus;
    created_at: string;
    profile: PublicProfile;
};

export type ThematicTemplate = {
    id: string;
    title: string;
    grid_size: GridSize;
    valid_from: string;
    valid_until: string;
};

export type AppVersionRequirements = {
    min_supported_version: string;
    latest_version: string;
    update_message?: string | null;
    store_url_ios?: string | null;
    store_url_android?: string | null;
};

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
    icon?: string;
    criteria: BadgeCriteria;
};

export type UserBadge = {
    id: string;
    earned_at: string;
    badge: Badge;
};

export type CardStatus = "available" | "used";

export type CardType = {
    id: string;
    code: string;
    label: string;
    description: string;
    icon?: string;
    coming_soon: boolean;
};

/** What a used "reco" card revealed.
 * Read live from `themes` via used_on_theme_id. */
export type UsedOnTheme = {
    label: string;
    recommended_book_title?: string;
    recommended_book_author?: string;
};

/** What a used "joker" card completed.
 * Read live via used_on_user_bingo_cell_id. */
export type UsedOnCell = {
    position: number;
    theme_label?: string;
    bingo_title: string;
};

/** What a used "grid" (avant-première) card unlocked.
 * Read live from `bingo_templates` via used_on_grid_id. */
export type UsedOnGrid = {
    title: string;
};

export type UserCard = {
    id: string;
    status: CardStatus;
    used_at?: string;
    used_on_user_bingo_cell_id?: string;
    used_on_cell?: UsedOnCell;
    used_on_theme_id?: string;
    used_on_theme?: UsedOnTheme;
    used_on_grid_id?: string;
    used_on_grid?: UsedOnGrid;
    /** Why this card was granted — null for the starting grant,
     * see lib/cardGrantReason.ts to turn this into a human-readable label. */
    granted_reason?: string | null;
    card_type: CardType;
};

/** A theme drawn with a "swap" (Bonne pioche) card, before it is kept. */
export type SwapTheme = Pick<Theme, "id" | "label" | "category">;

/** Result of spending a Reco card (use_reco_card RPC) — the theme's
 * recommendation, read fresh at the moment the card is used. */
export type ThemeRecommendation = {
    theme_label: string;
    recommended_book_title: string;
    recommended_book_author?: string;
};

export type CatalogueImportRef =
    | { isbn13: string }
    | { source: "bnf" | "open_library" | "google_books"; source_id: string };

/** A book search result: a work already in the catalogue (work_id, book_id =
 * its default edition), or a source hit to import first (ref). */
export type CatalogueEntry = {
    work_id: string | null;
    book_id: string | null;
    ref: CatalogueImportRef | null;
    title: string;
    authors: string[];
    cover_url: string | null;
    first_published_year: number | null;
    edition_count: number | null;
};

/** A book other readers logged for a theme, or plan to read for it. */
export type ThemeBook = CatalogueEntry & {
    average_rating: number | null;
    /** False while it is only an idea pinned on their cells. */
    is_read: boolean;
};

export type CatalogueBookIds = { work_id: string; book_id: string };

export type BookFormat =
    | "pocket"
    | "paperback"
    | "hardcover"
    | "ebook"
    | "audiobook"
    | "other";

export type WorkEdition = {
    id: string;
    isbn13: string | null;
    title: string;
    subtitle: string | null;
    publisher: string | null;
    collection: string | null;
    format: BookFormat | null;
    page_count: number | null;
    published_year: number | null;
    cover_url: string | null;
};

/** How far the reader is in a book in progress, and since when. */
export type ReadingProgress = Pick<
    UserBook,
    "id" | "current_page" | "page_total" | "started_at" | "book"
>;

type MyReading = {
    id: string;
    book_id: string;
    book_rating: number | null;
    book_note: string | null;
    read_at: string | null;
};

/** The work behind an edition (book_id), with the caller's readings of any
 * of its editions. average_rating is null without any rating. */
export type BookPage = {
    id: string;
    book_id: string;
    title: string;
    description: string | null;
    description_source: "bnf" | "open_library" | "google_books" | "manual" | null;
    first_published_year: number | null;
    default_book_id: string | null;
    authors: { id: string; name: string }[];
    genres: { code: string; label: string }[];
    editions: WorkEdition[];
    my_cells: (MyReading & {
        started_at: string | null;
        user_bingo_id: string;
        user_bingo_title: string;
        theme_label: string;
    })[];
    my_user_books: (MyReading & ReadingProgress & { status: UserBookStatus })[];
    /** My timed readings of the work, any edition; null when never timed. */
    my_reading_time: WorkReadingTime | null;
    community: {
        readers: number;
        ratings: number;
        average_rating: number | null;
    };
};

export type WorkReadingTime = { seconds: number; sessions: number };

/** My timed readings started during a year; seconds_by_month[0] = January. */
export type ReadingSessionStats = {
    total_seconds: number;
    session_count: number;
    pages: number;
    pages_per_hour: number | null;
    average_session_seconds: number | null;
    seconds_by_month: number[];
};

/** A timed reading of the book in progress, sent with the page reached. */
export type ReadingSessionInput = {
    started_at: string;
    ended_at: string;
    duration_seconds: number;
    start_page: number;
};
