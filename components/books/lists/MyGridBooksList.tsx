import { useState } from "react";
import { FlatList } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LogCellModal } from "../../bingo/detail/LogCellModal";
import { Bingo, BingoCell, BookEntry } from "../../../types";
import { EmptyState } from "../../ui/EmptyState";
import { bookListStyles } from "./bookListLayout";
import { BookCard } from "../BookCard";
import { BookDetailModal } from "../modals/BookDetailModal";
import { BooksHeader, MineSubTab, Tab } from "../BooksHeader";

type Props = {
    activeTab: Tab;
    onActiveTabChange: (tab: Tab) => void;
    mineSubTab: MineSubTab;
    onMineSubTabChange: (tab: MineSubTab) => void;
    books: BookEntry[];
    bingos: Bingo[] | undefined;
    onNavigateHome: () => void;
};

export function MyGridBooksList({
    activeTab,
    onActiveTabChange,
    mineSubTab,
    onMineSubTabChange,
    books,
    bingos,
    onNavigateHome,
}: Readonly<Props>) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<BookEntry | null>(null);
    const [editingCell, setEditingCell] = useState<BingoCell | null>(null);

    function matches(title: string, author?: string) {
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return `${title} ${author ?? ""}`.toLowerCase().includes(q);
    }

    const filteredBooks = books.filter((book) =>
        matches(book.book_title, book.book_author),
    );
    const isSearching = query.trim().length > 0;

    function findCell(book: BookEntry | null): BingoCell | null {
        if (!book) return null;
        return (
            bingos
                ?.flatMap((bingo) => bingo.cells)
                .find((cell) => cell.id === book.user_bingo_cell_id) ?? null
        );
    }

    const header = (
        <BooksHeader
            activeTab={activeTab}
            onActiveTabChange={onActiveTabChange}
            mineSubTab={mineSubTab}
            onMineSubTabChange={onMineSubTabChange}
            showSearch={books.length > 0}
            query={query}
            onQueryChange={setQuery}
        />
    );

    return (
        <SafeAreaView style={bookListStyles.safe} edges={["top"]}>
            <FlatList
                data={filteredBooks}
                keyExtractor={(item) => item.user_bingo_cell_id}
                renderItem={({ item }) => (
                    <BookCard item={item} onPress={() => setSelected(item)} />
                )}
                contentContainerStyle={bookListStyles.list}
                ListHeaderComponent={header}
                ListEmptyComponent={
                    isSearching ? (
                        <EmptyState message="Aucun livre ne correspond à ta recherche" />
                    ) : (
                        <EmptyState
                            message="Complète des cases de bingo pour retrouver tes livres lus !"
                            onAction={onNavigateHome}
                        />
                    )
                }
            />
            <BookDetailModal
                book={selected}
                onClose={() => setSelected(null)}
                onEdit={() => {
                    setEditingCell(findCell(selected));
                    setSelected(null);
                }}
            />
            <LogCellModal
                cell={editingCell}
                onClose={() => setEditingCell(null)}
            />
        </SafeAreaView>
    );
}
