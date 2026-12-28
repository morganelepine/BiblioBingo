import { useState } from "react";
import { useBingosQuery } from "../../../hooks/bingos/useBingos";
import { useUserBooksQuery } from "../../../hooks/books/useUserBooks";
import { useConfirmUseFlashbackCard } from "../../../hooks/profile/useCards";
import { isFlashbackTarget } from "../../../lib/bingo";
import { BingoCell, UserBook } from "../../../types";
import { CellPickerModal } from "../../books/modals/CellPickerModal";
import { FlashbackBookSheet } from "./FlashbackBookSheet";

type Props = {
    visible: boolean;
    onClose: () => void;
    /** Back to the hand of cards, when played from there. */
    onBack?: () => void;
};

/** Read book → case picker for spending a "flashback" card from the profile's Cards tab:
 * only books read outside the dates of at least one current grid are offered,
 * then only those grids (see CellPickerModal's isFlashback). */
export function PlayFlashbackCardModal({
    visible,
    onClose,
    onBack,
}: Readonly<Props>) {
    const { data: bingos, isLoading: isLoadingBingos } = useBingosQuery();
    const { data: userBooks, isLoading: isLoadingBooks } = useUserBooksQuery();
    const { confirm, isPending } = useConfirmUseFlashbackCard();
    const [selectedBook, setSelectedBook] = useState<UserBook | null>(null);

    const flashbackableBooks = (userBooks ?? []).filter(
        (book) =>
            book.status === "read" &&
            (bingos ?? []).some((bingo) =>
                isFlashbackTarget(bingo, book.read_at),
            ),
    );

    function handleClose() {
        setSelectedBook(null);
        onClose();
    }

    function handleSelectCell(cell: BingoCell) {
        if (!selectedBook) return;
        confirm(selectedBook, cell, handleClose);
    }

    return (
        <>
            <FlashbackBookSheet
                visible={visible && selectedBook === null}
                onClose={handleClose}
                onBack={onBack}
                isLoading={isLoadingBingos || isLoadingBooks}
                books={flashbackableBooks}
                onSelectBook={setSelectedBook}
            />

            <CellPickerModal
                visible={visible && selectedBook !== null}
                onClose={() => setSelectedBook(null)}
                onBack={() => setSelectedBook(null)}
                onSelectCell={handleSelectCell}
                isBusy={isPending}
                bookReadAt={selectedBook?.read_at}
                isFlashback
            />
        </>
    );
}
