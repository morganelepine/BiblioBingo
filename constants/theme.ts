// ─── Colors ──────────────────────────────────────────────────────────────────
export const Colors = {
    // Core
    primary: "#2c2684",
    onPrimary: "#FFFFFF",
    ink: "#2c2684",
    // Screens lie on paper; cards, sheets and modals are canvas laid over it.
    paper: "#FFF8EF",
    canvas: "#FFFFFF",
    inverseCanvas: "#2c2684",
    inverseInk: "#FFFFFF",

    // Ink opacity variants. 0.75 is the floor for 4.5:1 on paper and on most
    // pastel blocks: don't go lower for text.
    inkSecondary: "rgba(44, 38, 132, 0.85)",
    inkSubtle: "rgba(44, 38, 132, 0.8)",
    inkMuted: "rgba(44, 38, 132, 0.75)",
    inkFaint: "rgba(44, 38, 132, 0.75)",

    // Surfaces
    surfaceSoft: "#FBF2E6",
    hairline: "#E8DCCB",
    hairlineSoft: "#F3EADE",

    // Pastel blocks
    blockGreen: "#B2EEC9",
    blockOrange: "#FFCF9F",
    blockYellow: "#FDE4AB",
    blockMauve: "#E1BEFF",
    blockBlue: "#C1E3FF",
    blockPink: "#FFCBE6",
    blockNavy: "#2c2684",

    // Colorful texts
    textGreen: "#5CDFA4",
    textOrange: "#FF9F63",
    textMauve: "#9D74D9",
    textBlue: "#79C3FF",
    textYellow: "#FFCB51",
    textPink: "#EF649C",

    // Accents
    accentMagenta: "#FF3D8B",
    semanticSuccess: "#1EA64A",
    semanticError: "#CC0000",
    overlayScrim: "#000000",
    // Tints laid over a coloured block (badges).
    tintOnDark: "rgba(255,255,255,0.15)",
    tintOnLight: "rgba(0,0,0,0.08)",

    // Christmas
    christmasGreen: "#086651",
    christmasRed: "#d71b2d", // "#BF1C31",
} as const;

function hashPick(id: string, list: readonly string[]): string {
    let h = 0;
    for (const c of id) h = (h * 31 + (c.codePointAt(0) ?? 0)) & 0xffff;
    return list[h % list.length];
}

export function pickBlockColor(id: string): string {
    return hashPick(id, BlockColorList);
}

// Same deterministic pick as pickBlockColor, restricted to BlockDarkColorList
// — for uses where the pastel palette reads as too light (e.g. a border on a white card).
export function pickBlockDarkColor(id: string): string {
    return hashPick(id, BlockDarkColorList);
}

// Category → block color for bingo cells
export const CategoryBlock: Record<string, string> = {
    author: Colors.blockMauve,
    title: Colors.blockOrange,
    cover: Colors.blockGreen,
    genre: Colors.blockPink,
    theme: Colors.blockBlue,
    reading: Colors.blockYellow,
};

// card_type.code → border color for the profile Cards tab's slot tiles.
// Uses the darker text* variants (see BlockDarkColorList) rather than the pastel blocks
export const CardTypeBlock: Record<string, string> = {
    joker: Colors.textBlue,
    reco: Colors.textGreen,
    grid: Colors.textMauve,
};

// ─── Typography ──────────────────────────────────────────────────────────────
export const FontSize = {
    displayXl: 86,
    displayLg: 64,
    displayMd: 46,
    displaySm: 36,
    headline: 26,
    bodyXl: 24,
    bodyLg: 20,
    body: 18,
    bodySm: 16,
    button: 16,
    bodyXs: 14,
    caption: 12,
    bodyXxs: 10,
} as const;

export const FontWeight = {
    light: "300" as const,
    regular: "400" as const,
    medium: "500" as const,
    semibold: "600" as const,
    bold: "700" as const,
} as const;

// Names registered in app/_layout.tsx, one per file: a loaded font has a single
// weight, so components/ui/Text.tsx turns fontWeight into the matching family.
export const FontFamily = {
    heading: "Grandstander-Bold",
    body: "Nunito-Medium",
    bodyBold: "Nunito-Bold",
} as const;

// ─── Spacing (8px base) ──────────────────────────────────────────────────────
export const Spacing = {
    hair: 1,
    micro: 2,
    xxs: 4,
    xs: 8,
    sm: 12,
    md: 16,
    base: 20,
    lg: 24,
    xl: 32,
    xxl: 48,
    section: 96,
} as const;

// ─── Ordered palette for rotating assignment ───────────────────────────────────────────

export const BlockColorList = [
    Colors.blockGreen,
    Colors.blockPink,
    Colors.blockYellow,
    Colors.blockMauve,
    Colors.blockOrange,
    Colors.blockBlue,
] as const;

// Assigns each item a color by its position in `orderedIds` (index 0 = first
// created), cycling through BlockColorList. Unlike pickBlockColor's per-id
// hash, this stays predictable across a sequence — "the first grid is green,
// the second is cream, …" — and stable as new items are appended, as long as
// `orderedIds` keeps existing items in the same order.
export function assignBlockColorsByOrder(
    orderedIds: readonly string[],
): Map<string, string> {
    return new Map(
        orderedIds.map((id, index) => [
            id,
            BlockColorList[index % BlockColorList.length],
        ]),
    );
}

export const BlockDarkColorList = [
    Colors.textGreen,
    Colors.textMauve,
    Colors.textBlue,
    Colors.textOrange,
] as const;

// ─── Border Radius ───────────────────────────────────────────────────────────
export const BorderRadius = {
    xs: 2,
    sm: 6,
    md: 8,
    lg: 24,
    xl: 32,
    pill: 50,
    full: 9999,
} as const;

// Book covers at a 2:3-ish ratio.
export const CoverSize = {
    thumb: { width: 58, height: 88 },
    hero: { width: 96, height: 144 },
    focus: { width: 160, height: 240 },
} as const;
