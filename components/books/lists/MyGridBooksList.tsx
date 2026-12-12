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
import { PastYearGroups } from "./PastYearGroups";
import { splitByYear } from "../../../lib/bookYears";
import { useOpenBookPage } from "../../../hooks/books/useOpenBookPage";

type Props = {
    activeTab: Tab;
    onActiveTabChange: (tab: Tab) => void;
    mineSubTab: MineSubTab;
    onMineSubTabChange: (tab: MineSubTab) => void;
    books: BookEntry[];
    bingos: Bingo[] | undefined;
    currentYear: number;
    onNavigateHome: () => void;
};

export function MyGridBooksList({
    activeTab,
    onActiveTabChange,
    mineSubTab,
    onMineSubTabChange,
    books,
    bingos,
    currentYear,
    onNavigateHome,
}: Readonly<Props>) {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<BookEntry | null>(null);
    const openBookPage = useOpenBookPage();

    // Catalogue books open their page; free-text ones keep the detail modal.
    function open(book: BookEntry) {
        if (!openBookPage(book.book_id)) setSelected(book);
    }
    const [editingCell, setEditingCell] = useState<BingoCell | null>(null);

    function matches(title: string, author?: string) {
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return `${title} ${author ?? ""}`.toLowerCase().includes(q);
    }

    const isSearching = query.trim().length > 0;
    const { current, pastYears } = splitByYear(books, currentYear);
    // Searching looks across every year at once, so nothing found earlier
    // stays hidden behind a collapsed past-year section.
    const filteredBooks = (isSearching ? books : current).filter((book) =>
        matches(book.book_title, book.book_author),
    );

    function findCell(book: BookEntry | null): BingoCell | null {
        if (!book) return null;
        return (
            bingos
                ?.flatMap((bingo) => bingo.cells)
                .find((cell) => cell.id === book.user_bingo_cell_id) ?? null
        );
    }

    const editingBingo = bingos?.find(
        (b) => b.id === editingCell?.user_bingo_id,
    );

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

    function renderEmpty() {
        if (isSearching) {
            return (
                <EmptyState message="Aucun livre ne correspond à ta recherche" />
            );
        }
        return (
            <EmptyState
                message="Complète des cases de bingo pour retrouver tes livres lus cette année !"
                onAction={onNavigateHome}
            />
        );
    }

    return (
        <SafeAreaView style={bookListStyles.safe} edges={["top"]}>
            <FlatList
                data={filteredBooks}
                keyExtractor={(item) => item.user_bingo_cell_id}
                renderItem={({ item }) => (
                    <BookCard item={item} onPress={() => open(item)} />
                )}
                contentContainerStyle={bookListStyles.list}
                ListHeaderComponent={header}
                ListEmptyComponent={renderEmpty()}
                ListFooterComponent={
                    isSearching ? null : (
                        <PastYearGroups
                            groups={pastYears}
                            keyExtractor={(book) => book.user_bingo_cell_id}
                            renderItem={(book) => (
                                <BookCard
                                    item={book}
                                    onPress={() => open(book)}
                                />
                            )}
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
                bingo={editingBingo}
                onClose={() => setEditingCell(null)}
            />
        </SafeAreaView>
    );
}
