import { useState } from "react";
import { StyleSheet } from "react-native";
import { Spacing } from "../../constants/theme";
import { type BookRef, isSameBook } from "../../lib/stats";
import type { BookEntry, UserBook } from "../../types";
import { BookCard } from "../books/BookCard";
import { FoundBookSheet } from "../books/modals/FoundBookSheet";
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
    const [selected, setSelected] = useState<BookRef | null>(null);

    const reading = userBooks.find((b) => b.status === "reading");
    const ideas = userBooks.filter((b) => b.status === "idea");
    const readBooks: { key: string; item: BookEntry | UserBook }[] = [
        ...gridBooks.map((b) => ({ key: b.user_bingo_cell_id, item: b })),
        ...userBooks
            .filter((b) => b.status === "read")
            .map((b) => ({ key: b.id, item: b })),
    ].sort((a, b) =>
        (b.item.read_at ?? "").localeCompare(a.item.read_at ?? ""),
    );

    // The favourite is stored as text: its catalogue book, if any, is the one
    // among their readings.
    function selectFavorite({ title, author }: NonNullable<Props["favorite"]>) {
        const book = { book_title: title, book_author: author ?? undefined };
        setSelected(
            [...gridBooks, ...userBooks].find((b) => isSameBook(b, book)) ??
                book,
        );
    }

    return (
        <>
            {reading && (
                <HighlightedBook
                    label="Lecture en cours"
                    title={reading.book_title}
                    author={reading.book_author}
                    coverUrl={reading.cover_url}
                    onPress={() => setSelected(reading)}
                />
            )}
            {favorite && (
                <HighlightedBook
                    label="Coup de cœur"
                    title={favorite.title}
                    author={favorite.author}
                    favorite
                    onPress={() => selectFavorite(favorite)}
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
                        <BookCard
                            key={key}
                            item={item}
                            onPress={() => setSelected(item)}
                        />
                    ))
                )
            ) : ideas.length === 0 ? (
                <EmptyState
                    message={`${username} n'a pas encore ajouté d'idée de lecture`}
                />
            ) : (
                ideas.map((item) => (
                    <BookCard
                        key={item.id}
                        item={item}
                        onPress={() => setSelected(item)}
                    />
                ))
            )}

            <FoundBookSheet
                book={selected}
                onClose={() => setSelected(null)}
            />
        </>
    );
}

const styles = StyleSheet.create({
    tabs: { marginTop: Spacing.xxs, marginBottom: Spacing.md },
});
