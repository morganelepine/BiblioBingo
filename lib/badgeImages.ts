import { ImageSourcePropType } from "react-native";
import { withSeasonalOverrides } from "./season";

// Local artwork for badges, keyed by the badge's `code` column
// (the catalogue itself lives in the `badges` table, admin-managed — see AGENTS.md).
// A badge without a matching entry here just falls back to its `icon` emoji,
// so new badges can be added from the backoffice without requiring an app release.
const BASE_BADGE_IMAGES: Record<string, ImageSourcePropType> = {
    "premiere-page": require("../assets/badges/01-premiere-page.png"),
    "club-lecture": require("../assets/badges/02-club-lecture.png"),
    "carnet-adresses": require("../assets/badges/03-carnet-adresses.png"),
    pepite: require("../assets/badges/04-pepite.png"),
    infatigable: require("../assets/badges/05-infatigable.png"),
    bibliophage: require("../assets/badges/06-bibliophage.png"),
    insatiable: require("../assets/badges/07-insatiable.png"),
    legendaire: require("../assets/badges/08-legendaire.png"),
    cameleon: require("../assets/badges/09-cameleon.png"),
    "oeil-de-lynx": require("../assets/badges/10-oeil-de-lynx.png"),
    "jeu-de-mots": require("../assets/badges/11-jeu-de-mots.png"),
    bingo: require("../assets/badges/12-bingo.png"),
    trilogie: require("../assets/badges/13-trilogie.png"),
    pentalogie: require("../assets/badges/14-pentalogie.png"),
    decalogie: require("../assets/badges/15-decalogie.png"),
};

const CHRISTMAS_BADGE_IMAGES: Record<string, ImageSourcePropType> = {
    "premiere-page": require("../assets/badges/christmas/01-premiere-page.png"),
    "club-lecture": require("../assets/badges/christmas/02-club-lecture.png"),
    "carnet-adresses": require("../assets/badges/christmas/03-carnet-adresses.png"),
    pepite: require("../assets/badges/christmas/04-pepite.png"),
    infatigable: require("../assets/badges/christmas/05-infatigable.png"),
    bibliophage: require("../assets/badges/christmas/06-bibliophage.png"),
    insatiable: require("../assets/badges/christmas/07-insatiable.png"),
    legendaire: require("../assets/badges/christmas/08-legendaire.png"),
    cameleon: require("../assets/badges/christmas/09-cameleon.png"),
    "oeil-de-lynx": require("../assets/badges/christmas/10-oeil-de-lynx.png"),
    "jeu-de-mots": require("../assets/badges/christmas/11-jeu-de-mots.png"),
    bingo: require("../assets/badges/christmas/12-bingo.png"),
    trilogie: require("../assets/badges/christmas/13-trilogie.png"),
    pentalogie: require("../assets/badges/christmas/14-pentalogie.png"),
    decalogie: require("../assets/badges/christmas/15-decalogie.png"),
};

export const getBadgeImages = withSeasonalOverrides(BASE_BADGE_IMAGES, {
    christmas: CHRISTMAS_BADGE_IMAGES,
});
