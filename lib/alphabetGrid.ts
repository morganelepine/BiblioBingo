import { BlockColorList } from "../constants/theme";
import { Bingo } from "../types";
import { seededShuffle, uuidToSeed } from "./shuffle";

// This size is reserved for the alphabet grid, whose cells go from A to Z.
const ALPHABET_GRID_SIZE = 26;

export function isAlphabetGrid(bingo: Pick<Bingo, "grid_size">): boolean {
    return bingo.grid_size === ALPHABET_GRID_SIZE;
}

export function letterAt(position: number): string {
    return String.fromCodePoint(65 + position);
}

export type ExampleAuthor = { lastName: string; firstName?: string };

// By last name, from A to Z: shown on empty cells to make the rule obvious.
const EXAMPLE_AUTHORS: ExampleAuthor[] = [
    { lastName: "Audrain", firstName: "Ashley" },
    { lastName: "Barjavel", firstName: "René" },
    { lastName: "Collette", firstName: "Sandrine" },
    { lastName: "Demange", firstName: "Sophie" },
    { lastName: "Ernaux", firstName: "Annie" },
    { lastName: "Feeney", firstName: "Alice" },
    { lastName: "Giebel", firstName: "Karine" },
    { lastName: "Hislop", firstName: "Victoria" },
    { lastName: "Infante", firstName: "Denis" },
    { lastName: "Jenkins Reid", firstName: "Taylor" },
    { lastName: "Kepler", firstName: "Lars" },
    { lastName: "Lamy", firstName: "Rose" },
    { lastName: "Maynard", firstName: "Joyce" },
    { lastName: "Norek", firstName: "Olivier" },
    { lastName: "Orwell", firstName: "George" },
    { lastName: "Pinborough", firstName: "Sarah" },
    { lastName: "Queneau", firstName: "Raymond" },
    { lastName: "Renard", firstName: "Noémie" },
    { lastName: "Sullivan", firstName: "J. Courtney" },
    { lastName: "Tuil", firstName: "Karine" },
    { lastName: "Uhlman", firstName: "Fred" },
    { lastName: "Vingtras", firstName: "Marie" },
    { lastName: "Wolitzer", firstName: "Meg" },
    { lastName: "Xander", firstName: "Iliana" },
    { lastName: "Yarros", firstName: "Rebecca" },
    { lastName: "Ruiz Zafón", firstName: "Carlos" },
];

export function exampleAuthorAt(position: number): ExampleAuthor {
    return EXAMPLE_AUTHORS[position];
}

/** One random-looking color per position, never the same as the cell above or
 * to the left. Seeded by the grid's id, so colors hold between renders. */
export function letterColors(bingoId: string, numColumns: number): string[] {
    const seed = uuidToSeed(bingoId);
    const colors: string[] = [];
    for (let i = 0; i < ALPHABET_GRID_SIZE; i++) {
        const left = i % numColumns > 0 ? colors[i - 1] : undefined;
        const above = colors[i - numColumns];
        const [color] = seededShuffle(
            BlockColorList.filter((c) => c !== left && c !== above),
            seed + i,
        );
        colors.push(color);
    }
    return colors;
}

export type LetterCheckedBook = {
    book_title?: string | null;
    book_author?: string | null;
};

function toWords(text: string): string[] {
    return text
        .normalize("NFD")
        .replaceAll(/[\u0300-\u036f]/g, "")
        .toUpperCase()
        .replaceAll("Œ", "OE")
        .replaceAll("Æ", "AE")
        .split(/[^A-Z0-9]+/)
        .filter(Boolean);
}

/** A sentence saying the author doesn't match the letter, undefined if they do.
 * Every word but the first name counts, as last names can have several:
 * "Stephen King" fits K, "Taylor Jenkins Reid" J and R. */
export function getLetterWarning(
    position: number,
    { book_title, book_author }: LetterCheckedBook,
): string | undefined {
    const letter = letterAt(position);
    const names = toWords(book_author ?? "");
    if (names.length === 0) {
        return `L'auteur·ice de "${book_title}" n'est pas renseigné·e\u00A0: impossible de vérifier la lettre ${letter}.`;
    }
    const lastNames = names.length > 1 ? names.slice(1) : names;
    return lastNames.some((name) => name.startsWith(letter))
        ? undefined
        : `Le nom de l'auteur·ice de "${book_title}" (${book_author}) ne semble pas commencer par la lettre ${letter}.`;
}
