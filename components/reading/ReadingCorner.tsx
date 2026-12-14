import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Colors, FontSize, Spacing } from "../../constants/theme";
import { useOpenBookPage } from "../../hooks/books/useOpenBookPage";
import {
    useCurrentReading,
    useUserBooksQuery,
} from "../../hooks/books/useUserBooks";
import type { UserBook } from "../../types";
import { useReadingStatusActions } from "../../hooks/books/useReadingStatusActions";
import { useUserBookModals } from "../books/modals/useUserBookModals";
import { ActionSheet } from "../ui/ActionSheet";
import { LegendCard } from "../ui/LegendCard";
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
    const userBookModals = useUserBookModals();
    const readingStatus = useReadingStatusActions();
    const [pickingIdea, setPickingIdea] = useState(false);
    const [showingActions, setShowingActions] = useState(false);
    const [trackingPage, setTrackingPage] = useState<UserBook | null>(null);

    const { data: reading } = useCurrentReading();
    const ideas = userBooks?.filter((book) => book.status === "idea") ?? [];

    // Catalogue books open their page; free-text ones the detail modal.
    function openReading(book: UserBook) {
        if (!openBookPage(book.book_id)) userBookModals.showDetail(book);
    }

    return (
        <LegendCard label="Ma lecture du moment" style={styles.card}>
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
                                userBookModals.showForm({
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
                        ...readingStatus.actionsFor(reading, {
                            onFinish: () =>
                                userBookModals.showForm({
                                    status: "read",
                                    userBook: reading,
                                }),
                        }),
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
            {userBookModals.modals}
        </LegendCard>
    );
}

const styles = StyleSheet.create({
    card: { marginTop: Spacing.sm, marginBottom: Spacing.md },
    emptyContainer: { alignItems: "center", gap: Spacing.sm },
    empty: { fontSize: FontSize.bodySm, color: Colors.inkSecondary },
    choices: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs },
});
