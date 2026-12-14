import { useState } from "react";
import { FlatList } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useBingosQuery } from "../../../hooks/bingos/useBingos";
import { useOpenBookPage } from "../../../hooks/books/useOpenBookPage";
import { useAuth } from "../../../hooks/useAuth";
import { splitByYear } from "../../../lib/bookYears";
import { UserBook } from "../../../types";
import { AuthPromptModal } from "../../ui/AuthPromptModal";
import { EmptyState } from "../../ui/EmptyState";
import { useUserBookModals } from "../modals/useUserBookModals";
import { bookListStyles } from "./bookListLayout";
import { BookCard } from "../BookCard";
import { BooksHeader, MineSubTab, Tab } from "../BooksHeader";
import { PastYearGroups } from "./PastYearGroups";

type UserBooksSubTab = Exclude<MineSubTab, "withCell">;

const EMPTY_MESSAGE: Record<UserBooksSubTab, string> = {
    withoutCell:
        "Ajoute un livre lu cette année mais qui ne rentre dans aucune case",
    ideas: "Note des idées de lecture qui pourraient correspondre à des cases de ta grille",
};

const ADD_LABEL: Record<UserBooksSubTab, string> = {
    withoutCell: "Ajouter un livre déjà lu",
    ideas: "Ajouter une idée de lecture",
};

const AUTH_PROMPT_MESSAGE: Record<UserBooksSubTab, string> = {
    withoutCell: "Connecte-toi pour ajouter une lecture.",
    ideas: "Connecte-toi pour noter une idée de lecture.",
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
    const { session } = useAuth();
    const isGuest = !session;
    const [showAuthPrompt, setShowAuthPrompt] = useState(false);
    const { data: bingos } = useBingosQuery();
    const openBookPage = useOpenBookPage();
    const userBookModals = useUserBookModals({
        linkedLabelOf: findLinkedLabel,
    });

    // Catalogue books open their page; free-text ones keep the detail modal.
    function open(book: UserBook) {
        if (!openBookPage(book.book_id)) userBookModals.showDetail(book);
    }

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
            if (cell) return `${cell.theme?.label ?? "case"}`;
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
            onAddPress={() => {
                if (isGuest) {
                    setShowAuthPrompt(true);
                    return;
                }
                userBookModals.showForm({
                    status: mineSubTab === "withoutCell" ? "read" : "idea",
                    userBook: null,
                });
            }}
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
                        onPress={() => open(item)}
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
                                onPress={() => open(book)}
                            />
                        )}
                    />
                }
                ListEmptyComponent={
                    <EmptyState message={EMPTY_MESSAGE[mineSubTab]} />
                }
            />
            {userBookModals.modals}
            <AuthPromptModal
                visible={showAuthPrompt}
                onClose={() => setShowAuthPrompt(false)}
                message={AUTH_PROMPT_MESSAGE[mineSubTab]}
            />
        </SafeAreaView>
    );
}
