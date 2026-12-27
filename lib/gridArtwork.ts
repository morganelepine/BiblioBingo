import type { ImageSourcePropType } from "react-native";
import { BlockColorList } from "../constants/theme";
import type { Bingo } from "../types";
import { isAlphabetGrid } from "./alphabetGrid";

const ALPHABET_CAT = require("../assets/cats/writing.png");

const CATS = [
    require("../assets/cats/asleep.png"),
    require("../assets/cats/books.png"),
    require("../assets/cats/lamp.png"),
    require("../assets/cats/carrying.png"),
    require("../assets/cats/pile.png"),
    require("../assets/cats/librarian.png"),
    require("../assets/cats/cart.png"),
];

/** The drawing on a grid's card, from its creation rank (0 = oldest). */
export function gridArtwork(bingo: Bingo, rank: number): ImageSourcePropType {
    if (isAlphabetGrid(bingo)) return ALPHABET_CAT;
    return CATS[rank % CATS.length];
}

/** The color following a grid's own, for the tape holding its card. */
export function tapeColor(accent: string): string {
    const index = (BlockColorList as readonly string[]).indexOf(accent);
    return BlockColorList[(index + 1) % BlockColorList.length];
}
