import { useState } from "react";
import { ActivityIndicator, ScrollView, View } from "react-native";
import { useBingosQuery } from "../../../hooks/bingos/useBingos";
import { useUserBooksQuery } from "../../../hooks/books/useUserBooks";
import { useConfirmUseFlashbackCard } from "../../../hooks/profile/useCards";
import { Text } from "../../ui/Text";
import { Colors } from "../../../constants/theme";
import { isFlashbackTarget } from "../../../lib/bingo";
import { BingoCell, UserBook } from "../../../types";
import { BookCard } from "../../books/BookCard";
import { CellPickerModal } from "../../books/modals/CellPickerModal";
import { ModalSheet } from "../../ui/ModalSheet";
import { templateListStyles as styles } from "../../bingo/thematic/templateListStyles";

type Props = {
    visible: boolean;
    onClose: () => void;
};

/** Read book → case picker for spending a "flashback" card from the profile's Cards tab:
 * only books read outside the dates of at least one current grid are offered,
 * then only those grids (see CellPickerModal's isFlashback). */
export function PlayFlashbackCardModal({ visible, onClose }: Readonly<Props>) {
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
            <ModalSheet
                visible={visible && selectedBook === null}
                onClose={handleClose}
            >
                <View style={styles.header}>
                    <Text style={styles.subheading}>
                        {
                            "Quel livre lu hors des dates d'une grille souhaites-tu placer ?"
                        }
                    </Text>
                </View>

                <Content
                    isLoading={isLoadingBingos || isLoadingBooks}
                    books={flashbackableBooks}
                    onSelectBook={setSelectedBook}
                />
            </ModalSheet>

            <CellPickerModal
                visible={visible && selectedBook !== null}
                onClose={() => setSelectedBook(null)}
                onSelectCell={handleSelectCell}
                isBusy={isPending}
                bookReadAt={selectedBook?.read_at}
                isFlashback
            />
        </>
    );
}

function Content({
    isLoading,
    books,
    onSelectBook,
}: Readonly<{
    isLoading: boolean;
    books: UserBook[];
    onSelectBook: (book: UserBook) => void;
}>) {
    if (isLoading) {
        return (
            <View style={styles.loader}>
                <ActivityIndicator color={Colors.primary} />
            </View>
        );
    }

    if (books.length === 0) {
        return (
            <Text style={styles.emptyHint}>
                Aucun livre lu hors des dates de tes grilles en cours.
            </Text>
        );
    }

    return (
        <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
        >
            {books.map((book) => (
                <BookCard
                    key={book.id}
                    item={book}
                    onPress={() => onSelectBook(book)}
                />
            ))}
        </ScrollView>
    );
}
