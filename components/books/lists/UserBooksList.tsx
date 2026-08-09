import { useState } from "react";
import { FlatList } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useBingosQuery } from "../../../hooks/bingos/useBingos";
import { splitByYear } from "../../../lib/bookYears";
import { UserBook } from "../../../types";
import { EmptyState } from "../../ui/EmptyState";
import {
    AddUserBookConfig,
    AddUserBookModal,
} from "../modals/AddUserBookModal";
import { ApplyUserBookModal } from "../modals/ApplyUserBookModal";
import { bookListStyles } from "./bookListLayout";
import { BookCard } from "../BookCard";
import { BooksHeader, MineSubTab, Tab } from "../BooksHeader";
import { PastYearGroups } from "./PastYearGroups";
import { UserBookDetailModal } from "../modals/UserBookDetailModal";

type UserBooksSubTab = Exclude<MineSubTab, "withCell">;

const EMPTY_MESSAGE: Record<UserBooksSubTab, string> = {
    withoutCell:
        "Ajoute un livre déjà lu cette année mais qui ne rentre pour l'instant dans aucune case",
    ideas: "Note des idées de lecture qui pourraient correspondre à des cases de ta grille",
};

const ADD_LABEL: Record<UserBooksSubTab, string> = {
    withoutCell: "Ajouter un livre déjà lu",
    ideas: "Ajouter une idée de lecture",
};

type Props = {
    activeTab: Tab;
    onActiveTabChange: (tab: Tab) => void;
    mineSubTab: UserBooksSubTab;
    onMineSubTabChange: (tab: MineSubTab) => void;
    data: UserBook[];
    currentYear: number;
};

export function UserBooksList({
    activeTab,
    onActiveTabChange,
    mineSubTab,
    onMineSubTabChange,
    data,
    currentYear,
}: Readonly<Props>) {
    const [selectedUserBook, setSelectedUserBook] = useState<UserBook | null>(
        null,
    );
    const [addUserBookConfig, setAddUserBookConfig] =
        useState<AddUserBookConfig | null>(null);
    const [applyingUserBook, setApplyingUserBook] = useState<UserBook | null>(
        null,
    );
    const { data: bingos } = useBingosQuery();

    // Ideas have no read date yet — only "already read but unfiled" books
    // are worth splitting by reading year.
    const isReadTab = mineSubTab === "withoutCell";
    const { current, pastYears } = isReadTab
        ? splitByYear(data, currentYear)
        : { current: data, pastYears: [] };

    function findLinkedLabel(linkedCellId?: string): string | undefined {
        if (!linkedCellId) return undefined;
        for (const bingo of bingos ?? []) {
            const cell = bingo.cells.find((c) => c.id === linkedCellId);
            if (cell) return `${cell.themes?.label ?? "case"}`;
        }
        return undefined;
    }

    const header = (
        <BooksHeader
            activeTab={activeTab}
            onActiveTabChange={onActiveTabChange}
            mineSubTab={mineSubTab}
            onMineSubTabChange={onMineSubTabChange}
            addLabel={ADD_LABEL[mineSubTab]}
            onAddPress={() =>
                setAddUserBookConfig({
                    status: mineSubTab === "withoutCell" ? "read" : "idea",
                    userBook: null,
                })
            }
        />
    );

    return (
        <SafeAreaView style={bookListStyles.safe} edges={["top"]}>
            <FlatList
                data={current}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                    <BookCard
                        item={item}
                        linkedLabel={findLinkedLabel(item.linked_cell_id)}
                        onPress={() => setSelectedUserBook(item)}
                    />
                )}
                contentContainerStyle={bookListStyles.list}
                ListHeaderComponent={header}
                ListFooterComponent={
                    <PastYearGroups
                        groups={pastYears}
                        keyExtractor={(book) => book.id}
                        renderItem={(book) => (
                            <BookCard
                                item={book}
                                linkedLabel={findLinkedLabel(
                                    book.linked_cell_id,
                                )}
                                onPress={() => setSelectedUserBook(book)}
                            />
                        )}
                    />
                }
                ListEmptyComponent={
                    <EmptyState message={EMPTY_MESSAGE[mineSubTab]} />
                }
            />
            <UserBookDetailModal
                userBook={selectedUserBook}
                linkedLabel={findLinkedLabel(selectedUserBook?.linked_cell_id)}
                onClose={() => setSelectedUserBook(null)}
                onEdit={() => {
                    if (selectedUserBook) {
                        setAddUserBookConfig({
                            status: selectedUserBook.status,
                            userBook: selectedUserBook,
                        });
                    }
                    setSelectedUserBook(null);
                }}
                onApply={() => {
                    setApplyingUserBook(selectedUserBook);
                    setSelectedUserBook(null);
                }}
            />
            <AddUserBookModal
                config={addUserBookConfig}
                onClose={() => setAddUserBookConfig(null)}
                onSavedForAssign={(book) => {
                    setAddUserBookConfig(null);
                    setApplyingUserBook(book);
                }}
            />
            <ApplyUserBookModal
                userBook={applyingUserBook}
                onClose={() => setApplyingUserBook(null)}
            />
        </SafeAreaView>
    );
}
