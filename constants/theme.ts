// ─── Colors ──────────────────────────────────────────────────────────────────
export const Colors = {
    // Core
    primary: "#2c2684",
    onPrimary: "#FFFFFF",
    ink: "#2c2684",
    // Screens lie on paper; cards, sheets and modals are canvas laid over it.
    paper: "#FFFFFF",
    canvas: "#FFFFFF",
    inverseCanvas: "#2c2684",
    inverseInk: "#FFFFFF",

    // Ink opacity variants. 0.9 is the floor for 4.5:1 on the coral block:
    // don't go lower for text.
    inkSecondary: "rgba(44, 38, 132, 0.92)",
    inkSubtle: "rgba(44, 38, 132, 0.9)",
    inkMuted: "rgba(44, 38, 132, 0.9)",
    inkFaint: "rgba(44, 38, 132, 0.9)",

    // Surfaces
    surfaceSoft: "#F4F5FD",
    hairline: "#DDE0F2",
    hairlineSoft: "#ECEEF9",

    // Blocks: tints of the ink and of a coral accent.
    blockSky: "#A6D3FF",
    blockCoral: "#FF8573",
    // Halfway between the coral and the salmon.
    blockPeach: "#FFA496",
    blockLavender: "#E6E9FB",
    blockPeriwinkle: "#9FAFFF",
    blockPowder: "#BCC7FF",
    blockSalmon: "#FFC2B8",
    blockNavy: "#2c2684",

    // Colorful texts
    textSky: "#3FA9F5",
    textBrick: "#D63E2A",
    textPeriwinkle: "#5E6BEA",
    textPowder: "#8FA2FF",
    textCoral: "#FF6B57",

    // Accents
    // Hearts: 3:1 on white, which the coral block does not reach.
    accentCoral: "#F4553F",
    semanticSuccess: "#127A35",
    semanticError: "#CC0000",
    // Behind the modals: a deeper ink, for the screen to fade away.
    overlayScrim: "rgba(24, 20, 78, 0.65)",
    outlineOnDark: "rgba(255,255,255,0.45)",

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
// — for uses where the block palette reads as too light (e.g. a border on a white card).
export function pickBlockDarkColor(id: string): string {
    return hashPick(id, BlockDarkColorList);
}

// Category → block color for bingo cells
export const CategoryBlock: Record<string, string> = {
    author: Colors.blockPeriwinkle,
    title: Colors.blockCoral,
    cover: Colors.blockSky,
    genre: Colors.blockSalmon,
    theme: Colors.blockPowder,
    reading: Colors.blockLavender,
};

// card_type.code → color of the card's cat and of its tile in the profile.
// Uses the darker text* variants (see BlockDarkColorList) rather than the blocks
export const CardTypeBlock: Record<string, string> = {
    joker: Colors.textSky,
    reco: Colors.textCoral,
    grid: Colors.textPeriwinkle,
    late: Colors.textBrick,
    flashback: Colors.textPowder,
    swap: Colors.textSky,
};

// card_type.code → background of the card once drawn as a playing card, in the
// order of the hand: blues and corals take turns.
export const CardTypeFill: Record<string, string> = {
    flashback: Colors.blockPowder,
    late: Colors.blockCoral,
    joker: Colors.blockSky,
    reco: Colors.blockSalmon,
    grid: Colors.blockPeriwinkle,
    swap: Colors.blockPeach,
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
    heading: "DMMono-Medium",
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

// Strongest first: they color a user's first grids.
export const BlockColorList = [
    Colors.blockPeriwinkle,
    Colors.blockCoral,
    Colors.blockPowder,
    Colors.blockSalmon,
    Colors.blockSky,
    Colors.blockLavender,
] as const;

// Assigns each item a color by its position in `orderedIds` (index 0 = first
// created), cycling through BlockColorList. Unlike pickBlockColor's per-id
// hash, this stays predictable across a sequence — "the first grid is periwinkle,
// the second is coral, …" — and stable as new items are appended, as long as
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
    Colors.textSky,
    Colors.textPeriwinkle,
    Colors.textPowder,
    Colors.textBrick,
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

// ─── Shadows ─────────────────────────────────────────────────────────────────
// Paper laid on paper: a tint of the ink, short, never grey.
export const Shadow = {
    paper: "0px 1px 2px rgba(44, 38, 132, 0.16), 0px 4px 10px rgba(44, 38, 132, 0.12)",
} as const;

// Book covers at a 2:3-ish ratio.
export const CoverSize = {
    thumb: { width: 58, height: 88 },
    card: { width: 76, height: 114 },
    hero: { width: 96, height: 144 },
} as const;
