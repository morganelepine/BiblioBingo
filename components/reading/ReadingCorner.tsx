import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import { useOpenBookPage } from "../../hooks/books/useOpenBookPage";
import { useUserBooksQuery } from "../../hooks/books/useUserBooks";
import type { UserBook } from "../../types";
import {
    AddUserBookModal,
    type AddUserBookConfig,
} from "../books/modals/AddUserBookModal";
import { ApplyUserBookModal } from "../books/modals/ApplyUserBookModal";
import { UserBookDetailModal } from "../books/modals/UserBookDetailModal";
import { PillButton } from "../ui/PillButton";
import { CurrentReadingCard } from "./CurrentReadingCard";
import { IdeaPickerModal } from "./IdeaPickerModal";
import { ReadingStreakRow } from "./ReadingStreakRow";

/**
 * Home block: the book in progress and the daily reading streak, which only
 * shows once a book is in progress.
 */
export function ReadingCorner() {
    const { data: userBooks } = useUserBooksQuery();
    const openBookPage = useOpenBookPage();
    const [bookForm, setBookForm] = useState<AddUserBookConfig | null>(null);
    const [assigning, setAssigning] = useState<UserBook | null>(null);
    const [detail, setDetail] = useState<UserBook | null>(null);
    const [pickingIdea, setPickingIdea] = useState(false);

    const reading = userBooks?.find((book) => book.status === "reading");
    const ideas = userBooks?.filter((book) => book.status === "idea") ?? [];

    // Catalogue books open their page; free-text ones the detail modal.
    function openReading(book: UserBook) {
        if (!openBookPage(book.book_id)) setDetail(book);
    }

    return (
        <View style={styles.card}>
            <Text style={styles.label} accessibilityRole="header">
                Mon coin lecture
            </Text>

            {reading ? (
                <>
                    <CurrentReadingCard
                        reading={reading}
                        onPress={() => openReading(reading)}
                    />
                    <ReadingStreakRow />
                </>
            ) : (
                <>
                    <Text style={styles.empty}>Que lis-tu en ce moment ?</Text>
                    <View style={styles.choices}>
                        {ideas.length > 0 && (
                            <PillButton
                                label="Mes idées"
                                icon="bulb-outline"
                                onPress={() => setPickingIdea(true)}
                            />
                        )}
                        <PillButton
                            label="Chercher"
                            icon="search-outline"
                            variant={ideas.length > 0 ? "outline" : "filled"}
                            onPress={() =>
                                setBookForm({
                                    status: "reading",
                                    userBook: null,
                                })
                            }
                        />
                    </View>
                </>
            )}

            <IdeaPickerModal
                visible={pickingIdea}
                ideas={ideas}
                onClose={() => setPickingIdea(false)}
            />
            <UserBookDetailModal
                userBook={detail}
                onClose={() => setDetail(null)}
                onEdit={() => {
                    setBookForm({ status: "reading", userBook: detail });
                    setDetail(null);
                }}
                onApply={() => {
                    setAssigning(detail);
                    setDetail(null);
                }}
                onFinish={() => {
                    setBookForm({ status: "read", userBook: detail });
                    setDetail(null);
                }}
            />
            <AddUserBookModal
                config={bookForm}
                onClose={() => setBookForm(null)}
                onSavedForAssign={(book) => {
                    setBookForm(null);
                    setAssigning(book);
                }}
            />
            <ApplyUserBookModal
                userBook={assigning}
                onClose={() => setAssigning(null)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.blockYellow,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        marginBottom: Spacing.md,
        gap: Spacing.sm,
    },
    label: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
        letterSpacing: 1.2,
        textTransform: "uppercase",
    },
    empty: { fontSize: FontSize.bodyXs, color: Colors.inkSecondary },
    choices: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs },
});
