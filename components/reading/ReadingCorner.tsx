import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { BorderRadius, Colors, FontSize, Spacing } from "../../constants/theme";
import { useOpenBookPage } from "../../hooks/books/useOpenBookPage";
import {
    useCurrentReading,
    useUserBooksQuery,
} from "../../hooks/books/useUserBooks";
import type { UserBook } from "../../types";
import {
    AddUserBookModal,
    type AddUserBookConfig,
} from "../books/modals/AddUserBookModal";
import { ApplyUserBookModal } from "../books/modals/ApplyUserBookModal";
import { UserBookDetailModal } from "../books/modals/UserBookDetailModal";
import { ActionSheet } from "../ui/ActionSheet";
import { PillBadge } from "../ui/PillBadge";
import { PillButton } from "../ui/PillButton";
import { CurrentReadingCard } from "./CurrentReadingCard";
import { IdeaPickerModal } from "./IdeaPickerModal";
import { ReadingProgressModal } from "./ReadingProgressModal";
// import { ReadingStreakRow } from "./ReadingStreakRow";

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
    const [showingActions, setShowingActions] = useState(false);
    const [trackingPage, setTrackingPage] = useState<UserBook | null>(null);

    const { data: reading } = useCurrentReading();
    const ideas = userBooks?.filter((book) => book.status === "idea") ?? [];

    // Catalogue books open their page; free-text ones the detail modal.
    function openReading(book: UserBook) {
        if (!openBookPage(book.book_id)) setDetail(book);
    }

    return (
        <View style={styles.card}>
            {/* Astride the top border, centred: a full-width row, since an
                absolute child isn't centred by alignSelf. */}
            <View style={styles.labelRow}>
                <PillBadge
                    label="Ma lecture du moment"
                    header
                    style={styles.label}
                />
            </View>

            {reading ? (
                <>
                    <CurrentReadingCard
                        reading={reading}
                        onPress={() => setShowingActions(true)}
                    />
                    {/* <ReadingStreakRow /> */}
                </>
            ) : (
                <View style={styles.emptyContainer}>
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
                </View>
            )}

            {reading && (
                <ActionSheet
                    visible={showingActions}
                    title={reading.book_title}
                    onClose={() => setShowingActions(false)}
                    actions={[
                        {
                            label: "Noter ma page",
                            icon: "bookmark-outline",
                            onPress: () => setTrackingPage(reading),
                        },
                        {
                            label: "Je l'ai fini",
                            icon: "checkmark",
                            onPress: () =>
                                setBookForm({
                                    status: "read",
                                    userBook: reading,
                                }),
                        },
                        {
                            label: "Voir la fiche",
                            icon: "book-outline",
                            onPress: () => openReading(reading),
                        },
                    ]}
                />
            )}
            <ReadingProgressModal
                reading={trackingPage}
                onClose={() => setTrackingPage(null)}
            />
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

// About half the badge's height, so the border runs through its middle.
const LABEL_OFFSET = 11;

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.canvas,
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.lg,
        paddingHorizontal: Spacing.lg,
        paddingTop: Spacing.xl,
        paddingBottom: Spacing.lg,
        marginTop: Spacing.sm,
        marginBottom: Spacing.md,
        gap: Spacing.sm,
    },
    labelRow: {
        position: "absolute",
        top: -LABEL_OFFSET,
        left: 0,
        right: 0,
        alignItems: "center",
    },
    // Opaque, to hide the border behind it.
    // alignSelf overrides the badge's own flex-start.
    label: { backgroundColor: Colors.canvas, alignSelf: "center" },
    emptyContainer: { alignItems: "center", gap: Spacing.sm },
    empty: { fontSize: FontSize.bodySm, color: Colors.inkSecondary },
    choices: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs },
});
