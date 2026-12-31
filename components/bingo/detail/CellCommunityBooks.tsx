import { useState } from "react";
import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import {
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { useThemeBooks } from "../../../hooks/books/useBookCatalogue";
import { useKeepIdea } from "../../../hooks/books/useKeepIdea";
import type { BookRef } from "../../../lib/stats";
import type { ThemeBook } from "../../../types";
import { BookPhoto } from "../../books/BookPhoto";
import { FoundBookSheet } from "../../books/modals/FoundBookSheet";
import { Hearts } from "../../ui/Hearts";
import { Text } from "../../ui/Text";
import { ideaStyles } from "./ideaStyles";

const PHOTO_SIZE = { width: 96, height: 138 };

type Props = {
    themeId: string;
    tapeColor: string;
    /** Fills the form with a book the reader has read too. */
    onPick: (book: ThemeBook) => void;
    /** Closes the modal hosting the list before leaving the screen. */
    onNavigate: () => void;
};

const toBookRef = (book: ThemeBook): BookRef => ({
    book_id: book.book_id ?? undefined,
    book_title: book.title,
    book_author: book.authors.join(", ") || undefined,
    cover_url: book.cover_url ?? undefined,
    book: book.work_id ? { page_count: null, work_id: book.work_id } : null,
});

/** What other readers read or plan to read for this theme, if anything. */
export function CellCommunityBooks({
    themeId,
    tapeColor,
    onPick,
    onNavigate,
}: Readonly<Props>) {
    const { data: books } = useThemeBooks(themeId);
    const { isInLibrary } = useKeepIdea();
    const [selected, setSelected] = useState<ThemeBook | null>(null);

    if (!books?.length) return null;

    return (
        <View style={styles.section}>
            <Text style={ideaStyles.title} accessibilityRole="header">
                {"D'autres personnes l'ont lu\nou envisagent de le lire"}
            </Text>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.row}
            >
                {books.map((book, index) => (
                    <BookTile
                        key={book.work_id}
                        book={book}
                        position={index}
                        tapeColor={tapeColor}
                        isKept={isInLibrary(toBookRef(book))}
                        onPress={() => setSelected(book)}
                    />
                ))}
            </ScrollView>

            <FoundBookSheet
                book={selected && toBookRef(selected)}
                onClose={() => setSelected(null)}
                onPick={selected ? () => onPick(selected) : undefined}
                onNavigate={onNavigate}
            />
        </View>
    );
}

type BookTileProps = {
    book: ThemeBook;
    position: number;
    tapeColor: string;
    isKept: boolean;
    onPress: () => void;
};

function BookTile({
    book,
    position,
    tapeColor,
    isKept,
    onPress,
}: Readonly<BookTileProps>) {
    const author = book.authors[0];
    const rating = book.average_rating;
    const label = [
        book.title,
        author && `de ${author}`,
        rating !== null &&
            `note moyenne ${rating.toLocaleString("fr-FR")} sur 5`,
        isKept && "dans ta bibliothèque",
    ]
        .filter(Boolean)
        .join(", ");

    return (
        <TouchableOpacity
            style={[ideaStyles.tile, styles.tile]}
            onPress={onPress}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={label}
        >
            <BookPhoto
                title={book.title}
                coverUrl={book.cover_url ?? undefined}
                tapeColor={tapeColor}
                position={position}
                width={PHOTO_SIZE.width}
                height={PHOTO_SIZE.height}
            />
            <Text style={styles.bookTitle} numberOfLines={2}>
                {book.title}
            </Text>
            <Hearts rating={rating ?? undefined} />
            {isKept && (
                <Text style={styles.caption}>✓ Dans ta bibliothèque</Text>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    section: {
        gap: Spacing.xs,
        marginTop: Spacing.lg,
        marginBottom: Spacing.md,
    },
    row: { gap: Spacing.sm },
    tile: { width: PHOTO_SIZE.width + 2 * Spacing.sm },
    bookTitle: {
        marginTop: Spacing.xxs,
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
        textAlign: "center",
    },
    caption: {
        fontSize: FontSize.caption,
        color: Colors.inkSecondary,
        textAlign: "center",
    },
});
