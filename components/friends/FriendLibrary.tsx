import { useState } from "react";
import { StyleSheet } from "react-native";
import { Spacing } from "../../constants/theme";
import type { BookEntry, UserBook } from "../../types";
import { BookCard, type BookCardItem } from "../books/BookCard";
import { EmptyState } from "../ui/EmptyState";
import { TabSwitcher } from "../ui/TabSwitcher";
import { HighlightedBook } from "./HighlightedBook";

type SubTab = "read" | "ideas";

type Props = {
    username: string;
    /** Read for a cell of a grid. */
    gridBooks: BookEntry[];
    userBooks: UserBook[];
    favorite: { title: string; author: string | null } | null;
};

/** A friend's books: in progress and favourite on top, then read or to read. */
export function FriendLibrary({
    username,
    gridBooks,
    userBooks,
    favorite,
}: Readonly<Props>) {
    const [subTab, setSubTab] = useState<SubTab>("read");

    const reading = userBooks.find((b) => b.status === "reading");
    const ideas = userBooks.filter((b) => b.status === "idea");
    const readBooks: { key: string; item: BookCardItem }[] = [
        ...gridBooks.map((b) => ({ key: b.user_bingo_cell_id, item: b })),
        ...userBooks
            .filter((b) => b.status === "read")
            .map((b) => ({ key: b.id, item: b })),
    ].sort((a, b) =>
        (b.item.read_at ?? "").localeCompare(a.item.read_at ?? ""),
    );

    return (
        <>
            {reading && (
                <HighlightedBook
                    label="Lecture en cours"
                    title={reading.book_title}
                    author={reading.book_author}
                    coverUrl={reading.cover_url}
                />
            )}
            {favorite && (
                <HighlightedBook
                    label="Coup de cœur"
                    title={favorite.title}
                    author={favorite.author}
                    favorite
                />
            )}

            <TabSwitcher
                active={subTab}
                onChange={setSubTab}
                tabs={[
                    { key: "read", label: "Lus" },
                    { key: "ideas", label: "À lire" },
                ]}
                secondary
                style={styles.tabs}
            />

            {subTab === "read" ? (
                readBooks.length === 0 ? (
                    <EmptyState
                        message={`${username} n'a pas encore enregistré de lecture`}
                    />
                ) : (
                    readBooks.map(({ key, item }) => (
                        <BookCard key={key} item={item} />
                    ))
                )
            ) : ideas.length === 0 ? (
                <EmptyState
                    message={`${username} n'a pas encore ajouté d'idée de lecture`}
                />
            ) : (
                ideas.map((item) => <BookCard key={item.id} item={item} />)
            )}
        </>
    );
}

const styles = StyleSheet.create({
    tabs: { marginTop: Spacing.xxs, marginBottom: Spacing.md },
});
