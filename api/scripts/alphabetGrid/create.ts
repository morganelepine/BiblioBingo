import type { Prisma } from "../../src/generated/prisma/client.js";
import { createYearlyAuthorGrid } from "../yearlyGrid/create.js";

const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

const themeLabel = (letter: string) =>
    `Un livre dont le nom de l'auteur·ice commence par la lettre ${letter}`;

// Position = rank in the alphabet: the app draws each cell's letter from it.
export function createAlphabetGrid(tx: Prisma.TransactionClient) {
    return createYearlyAuthorGrid(tx, "De A à Z", LETTERS.map(themeLabel));
}
