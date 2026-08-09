import { ImageSourcePropType } from "react-native";

// Local artwork for cards, keyed by the card_type's `code` column
// (the catalogue itself lives in the `card_types` table — see AGENTS.md).
// A card type without a matching entry here just falls back to its `icon` emoji,
// so a new card type can be added in Supabase without requiring an app release.
export const CARD_IMAGES: Record<string, ImageSourcePropType> = {
    joker: require("../assets/cards/joker.png"),
    reco: require("../assets/cards/reco.png"),
    grid: require("../assets/cards/grid.png"),
};
