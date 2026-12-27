import { ImageSourcePropType } from "react-native";
import { withSeasonalOverrides } from "./season";

// Local artwork for cards, keyed by the card's `code` column. Black line
// drawings: CardIcon gives them their color.
const BASE_CARD_IMAGES: Record<string, ImageSourcePropType> = {
    joker: require("../assets/cards/joker.png"),
    reco: require("../assets/cards/reco.png"),
    grid: require("../assets/cards/grid.png"),
    swap: require("../assets/cards/swap.png"),
    late: require("../assets/cards/late.png"),
    flashback: require("../assets/cards/flashback.png"),
};

// No Christmas `swap` artwork yet: it keeps its base image during the season.
const CHRISTMAS_CARD_IMAGES: Record<string, ImageSourcePropType> = {
    joker: require("../assets/cards/christmas/joker.png"),
    reco: require("../assets/cards/christmas/reco.png"),
    grid: require("../assets/cards/christmas/grid.png"),
    late: require("../assets/cards/christmas/late.png"),
    flashback: require("../assets/cards/christmas/flashback.png"),
};

export const getCardImages = withSeasonalOverrides(BASE_CARD_IMAGES, {
    christmas: CHRISTMAS_CARD_IMAGES,
});
