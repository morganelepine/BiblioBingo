// Services look card types up by code, and the app keys its artwork on it.
export const CARD_CODES = [
    "joker",
    "reco",
    "grid",
    "late",
    "flashback",
    "swap",
] as const;

export type CardCode = (typeof CARD_CODES)[number];
