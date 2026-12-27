import type { ImageSourcePropType } from "react-native";
import { withSeasonalOverrides } from "./season";

// Cropped to the drawing: a blank edge would lift the cat off the block.
const HERO_CATS = {
    books: require("../assets/cats/pile.png"),
    friends: require("../assets/cats/carrying.png"),
    stats: require("../assets/cats/writing.png"),
    profile: require("../assets/cats/librarian.png"),
} satisfies Record<string, ImageSourcePropType>;

export type HeroCat = keyof typeof HERO_CATS;

export const getHeroCats = withSeasonalOverrides(HERO_CATS, {
    christmas: {
        books: require("../assets/cats/christmas/string-lights.png"),
        friends: require("../assets/cats/christmas/gingerbread.png"),
        stats: require("../assets/cats/christmas/sleigh.png"),
        profile: require("../assets/cats/christmas/drummer.png"),
    },
});
