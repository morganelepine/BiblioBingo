import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Colors, Spacing } from "../../../constants/theme";
import { useBingosQuery } from "../../../hooks/bingos/useBingos";
import { useUserBooksQuery } from "../../../hooks/books/useUserBooks";
import { formatNumericDate } from "../../../lib/date";
import type { BingoCell, BookPage } from "../../../types";
import { LogCellModal } from "../../bingo/detail/LogCellModal";
import {
    AddUserBookModal,
    type AddUserBookConfig,
} from "../modals/AddUserBookModal";
import { ReadingCard } from "./ReadingCard";
import { WorkSection, workTextStyles } from "./WorkSection";

type Props = Pick<BookPage, "my_cells" | "my_user_books">;

function dateTile(readAt: string | null) {
    return {
        label: "Date",
        value: readAt ? formatNumericDate(readAt) : "—",
        color: Colors.blockYellow,
    };
}

export function MyFootprint({ my_cells, my_user_books }: Readonly<Props>) {
    const router = useRouter();
    // The edit modals take the full rows the rest of the app already caches.
    const { data: bingos } = useBingosQuery();
    const { data: userBooks } = useUserBooksQuery();
    const [editingCell, setEditingCell] = useState<BingoCell | null>(null);
    const [editingUserBook, setEditingUserBook] =
        useState<AddUserBookConfig | null>(null);
    const isEmpty = my_cells.length === 0 && my_user_books.length === 0;

    function editCell(cellId: string) {
        const cell = bingos
            ?.flatMap((bingo) => bingo.cells)
            .find((c) => c.id === cellId);
        if (cell) setEditingCell(cell);
    }

    function editUserBook(userBookId: string) {
        const userBook = userBooks?.find((book) => book.id === userBookId);
        if (userBook) setEditingUserBook({ status: userBook.status, userBook });
    }

    return (
        <WorkSection eyebrow="Mon empreinte">
            {isEmpty ? (
                <Text style={workTextStyles.muted}>
                    Tu n'as pas encore noté ce livre. Il t'attend peut-être sur
                    une case ?
                </Text>
            ) : (
                <View style={styles.list}>
                    {my_cells.map((cell) => (
                        <ReadingCard
                            key={cell.id}
                            tiles={[
                                {
                                    label: "Grille",
                                    value: cell.user_bingo_title,
                                    color: Colors.blockGreen,
                                },
                                {
                                    label: "Thème",
                                    value: cell.theme_label,
                                    color: Colors.blockMauve,
                                },
                                dateTile(cell.read_at),
                            ]}
                            rateable
                            rating={cell.book_rating}
                            note={cell.book_note}
                            onEdit={() => editCell(cell.id)}
                            onPress={() =>
                                router.push(`/bingo/${cell.user_bingo_id}`)
                            }
                            pressLabel={`Ouvrir la grille ${cell.user_bingo_title}`}
                        />
                    ))}
                    {my_user_books.map((userBook) => (
                        <ReadingCard
                            key={userBook.id}
                            tiles={[
                                {
                                    label: "Grille",
                                    value:
                                        userBook.status === "read"
                                            ? "Hors grille"
                                            : "Idée de lecture",
                                    color: Colors.blockGreen,
                                },
                                dateTile(userBook.read_at),
                            ]}
                            rateable={userBook.status === "read"}
                            rating={userBook.book_rating}
                            note={userBook.book_note}
                            onEdit={() => editUserBook(userBook.id)}
                        />
                    ))}
                </View>
            )}
            <LogCellModal
                cell={editingCell}
                bingo={bingos?.find((b) => b.id === editingCell?.user_bingo_id)}
                onClose={() => setEditingCell(null)}
            />
            <AddUserBookModal
                config={editingUserBook}
                onClose={() => setEditingUserBook(null)}
            />
        </WorkSection>
    );
}

const styles = StyleSheet.create({
    list: { gap: Spacing.sm },
});
