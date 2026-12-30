// Fictional catalogue for the Neon "dev" branch, so the app can be tried end to end.
// Public file: no real data. Prod gets its real catalogue from the Phase 5 data script.
//
// Usage: npm run seed -- --confirm-host=<host of DATABASE_URL>
// The host check stops an accidental run against prod (fictional rows would stay there).
// Idempotent: rows are matched by code (cards, badges), label (themes) or title
// (templates) and left as they are when already present.

process.loadEnvFile();

const { prisma } = await import("../src/db/prisma.js");
const { CARD_CODES } = await import("../src/lib/cardCodes.js");
type ThemeCategory = import("../src/generated/prisma/client.js").ThemeCategory;
type ThemePeriod = import("../src/generated/prisma/client.js").ThemePeriod;

const host = new URL(process.env.DATABASE_URL ?? "").host;
const confirmed = process.argv
    .find((arg) => arg.startsWith("--confirm-host="))
    ?.split("=")[1];
if (confirmed !== host) {
    console.error(`Refusing to seed ${host}: pass --confirm-host=${host}`);
    process.exit(1);
}

const CARD_LABELS: Record<(typeof CARD_CODES)[number], [string, string]> = {
    joker: ["Joker", "Valide une case sans livre."],
    reco: ["Coup de pouce", "Dévoile le livre conseillé pour un thème."],
    grid: ["Avant-première", "Ajoute une grille thématique en avance."],
    late: ["Retardataire", "Rouvre une grille thématique expirée pour un mois."],
    flashback: ["Flashback", "Pose sur une case un livre lu avant la grille."],
    swap: ["Échange", "Bientôt disponible."],
};

// Codes match the app's artwork (lib/badgeImages.ts); thresholds are dev values.
const BADGES = [
    ["premiere-page", "Première page", { metric: "books_read_count", threshold: 1 }],
    ["infatigable", "Infatigable", { metric: "books_read_count", threshold: 10 }],
    ["bibliophage", "Bibliophage", { metric: "books_read_count", threshold: 25 }],
    ["insatiable", "Insatiable", { metric: "books_read_count", threshold: 50 }],
    ["legendaire", "Légendaire", { metric: "books_read_count", threshold: 100 }],
    ["club-lecture", "Club lecture", { metric: "friends_count", threshold: 1 }],
    ["carnet-adresses", "Carnet d'adresses", { metric: "friends_count", threshold: 5 }],
    ["pepite", "Pépite", { metric: "favorite_book_set" }],
    ["cameleon", "Caméléon", { metric: "grid_categories_covered", threshold: 6 }],
    ["oeil-de-lynx", "Œil de lynx", { metric: "cover_theme_completions", threshold: 3 }],
    ["jeu-de-mots", "Jeu de mots", { metric: "title_theme_completions", threshold: 3 }],
    ["bingo", "Bingo", { metric: "completed_bingos_count", threshold: 1 }],
    ["trilogie", "Trilogie", { metric: "completed_bingos_count", threshold: 3 }],
    ["pentalogie", "Pentalogie", { metric: "completed_bingos_count", threshold: 5 }],
    ["decalogie", "Décalogie", { metric: "completed_bingos_count", threshold: 10 }],
] as const;

const CATEGORIES: [ThemeCategory, string][] = [
    ["author", "Autrice ou auteur"],
    ["title", "Titre"],
    ["cover", "Couverture"],
    ["genre", "Genre"],
    ["theme", "Thème"],
    ["reading", "Lecture"],
];
const PERIODS: ThemePeriod[] = ["spring", "summer", "autumn", "winter"];
const CONSTANT_SIZES = [6, 12, 24, 36, 48, 60];
const THEME_COUNT = Math.max(...CONSTANT_SIZES);

const DAY = 86_400_000;
const today = new Date();
const utcDay = (offsetDays: number) =>
    new Date(
        Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()) +
            offsetDays * DAY,
    );
const year = today.getUTCFullYear();

await prisma.card.createMany({
    data: CARD_CODES.map((code) => ({
        code,
        label: CARD_LABELS[code][0],
        description: CARD_LABELS[code][1],
        coming_soon: code === "swap",
    })),
    skipDuplicates: true,
});

await prisma.badge.createMany({
    data: BADGES.map(([code, label, criteria]) => ({
        code,
        label,
        description: `Badge de dev (${criteria.metric}).`,
        criteria,
    })),
    skipDuplicates: true,
});

const themeIds: string[] = [];
for (let i = 0; i < THEME_COUNT; i++) {
    const [category, name] = CATEGORIES[i % CATEGORIES.length]!;
    const label = `${name} n°${i + 1}`;
    const existing = await prisma.theme.findFirst({
        where: { label },
        select: { id: true },
    });
    const theme =
        existing ??
        (await prisma.theme.create({
            data: {
                label,
                category,
                // A few seasonal themes, to exercise the season badges in the UI.
                periods: i % 10 === 0 ? [PERIODS[(i / 10) % PERIODS.length]!] : [],
                recommended_book_title: `Livre conseillé n°${i + 1}`,
                recommended_book_author: "Plume Fictive",
            },
            select: { id: true },
        }));
    themeIds.push(theme.id);
}

async function ensureTemplate(
    title: string,
    kind: "constant" | "thematic",
    gridSize: number,
    validFrom: Date,
    validUntil: Date,
    themeOffset = 0,
) {
    const existing = await prisma.bingoTemplate.findFirst({
        where: { title, grid_size: gridSize, kind },
        select: { id: true },
    });
    if (existing) return;
    await prisma.bingoTemplate.create({
        data: {
            title,
            kind,
            grid_size: gridSize,
            valid_from: validFrom,
            valid_until: validUntil,
            cells: {
                create: Array.from({ length: gridSize }, (_, position) => ({
                    position,
                    theme_id: themeIds[(position + themeOffset) % themeIds.length]!,
                })),
            },
        },
    });
}

// Same theme at the same position whatever the size, as in prod: resizing keeps
// the kept cells consistent with the new template.
for (const size of CONSTANT_SIZES) {
    await ensureTemplate(
        `Édition ${year}`,
        "constant",
        size,
        new Date(Date.UTC(year, 0, 1)),
        new Date(Date.UTC(year, 11, 31)),
    );
}

// Current (add), upcoming (needs a grid card) and expired (late card) thematic grids.
await ensureTemplate("Grille thématique en cours", "thematic", 9, utcDay(-15), utcDay(45), 6);
await ensureTemplate("Grille thématique à venir", "thematic", 6, utcDay(30), utcDay(90), 15);
await ensureTemplate("Grille thématique expirée", "thematic", 6, utcDay(-90), utcDay(-10), 21);

await prisma.appVersionRequirement.upsert({
    where: { id: 1 },
    create: { min_supported_version: "1.0.0", latest_version: "1.0.0" },
    update: {},
});

const counts = {
    cards: await prisma.card.count(),
    badges: await prisma.badge.count(),
    themes: await prisma.theme.count(),
    templates: await prisma.bingoTemplate.count(),
};
console.log(`Seeded ${host}:`, counts);
