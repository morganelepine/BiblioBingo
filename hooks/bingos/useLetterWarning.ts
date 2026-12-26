import {
    getLetterWarning,
    isAlphabetGrid,
    LetterCheckedBook,
} from "../../lib/alphabetGrid";
import { CellRef, useBingosQuery } from "./useBingos";

/** Returns a check to run before placing a book: a sentence to show when it
 * doesn't match its alphabet cell's letter, undefined otherwise. Never blocks. */
export function useLetterWarning() {
    const { data: bingos } = useBingosQuery();

    return (cell: CellRef, book: LetterCheckedBook): string | undefined => {
        const bingo = bingos?.find((b) => b.id === cell.user_bingo_id);
        return bingo && isAlphabetGrid(bingo)
            ? getLetterWarning(cell.position, book)
            : undefined;
    };
}
