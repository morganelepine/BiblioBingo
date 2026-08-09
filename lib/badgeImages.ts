import { ImageSourcePropType } from "react-native";

// Local artwork for badges, keyed by the badge's `code` column
// (the catalogue itself lives in the `badges` table, admin-managed — see AGENTS.md).
// A badge without a matching entry here just falls back to its `icon` emoji,
// so new badges can be added in Supabase without requiring an app release.
export const BADGE_IMAGES: Record<string, ImageSourcePropType> = {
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
