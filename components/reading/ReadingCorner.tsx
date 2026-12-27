import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "../ui/Text";
import { Colors, FontFamily, FontSize, Spacing } from "../../constants/theme";
import { useOpenBookPage } from "../../hooks/books/useOpenBookPage";
import {
    useCurrentReading,
    useUserBooksQuery,
} from "../../hooks/books/useUserBooks";
import type { UserBook } from "../../types";
import { useReadingStatusActions } from "../../hooks/books/useReadingStatusActions";
import { useAuth } from "../../hooks/useAuth";
import { useReadingTimer } from "../../hooks/reading/useReadingTimer";
import { useUserBookModals } from "../books/modals/useUserBookModals";
import { ActionSheet } from "../ui/ActionSheet";
import { AuthPromptModal } from "../ui/AuthPromptModal";
import { PaperCard } from "../ui/PaperCard";
import { PillButton } from "../ui/PillButton";
import { CurrentReadingCard } from "./CurrentReadingCard";
import { IdeaPickerModal } from "./IdeaPickerModal";
import { ReadingHeader } from "./ReadingHeader";
import { ReadingProgressModal } from "./ReadingProgressModal";
import { ReadingTimerRow } from "./ReadingTimerRow";
// import { ReadingStreakRow } from "./ReadingStreakRow";

/**
 * Home block: the book in progress and the daily reading streak, which only
 * shows once a book is in progress. A guest gets the empty block, which asks
 * to sign in.
 */
export function ReadingCorner() {
    const { session } = useAuth();
    const [showAuthPrompt, setShowAuthPrompt] = useState(false);
    const { data: userBooks } = useUserBooksQuery();
    const openBookPage = useOpenBookPage();
    const userBookModals = useUserBookModals();
    const readingStatus = useReadingStatusActions();
    const [pickingIdea, setPickingIdea] = useState(false);
    const [showingActions, setShowingActions] = useState(false);
    const [trackingPage, setTrackingPage] = useState<UserBook | null>(null);
    const [stoppingTimer, setStoppingTimer] = useState(false);

    const { data: reading } = useCurrentReading();
    const readingTimer = useReadingTimer(reading);
    const router = useRouter();

    function searchBook() {
        if (!session) {
            setShowAuthPrompt(true);
            return;
        }
        userBookModals.showForm({ status: "reading", userBook: null });
    }

    function startTimer() {
        readingTimer.start();
        router.push("/reading-timer");
    }
    const ideas = userBooks?.filter((book) => book.status === "idea") ?? [];

    // Catalogue books open their page; free-text ones the detail modal.
    function openReading(book: UserBook) {
        if (!openBookPage(book.book_id)) userBookModals.showDetail(book);
    }

    function trackPage(book: UserBook, timed: boolean) {
        setStoppingTimer(timed);
        setTrackingPage(book);
    }

    // Paused while the page is asked: closing without saving keeps the time.
    function stopTimer(book: UserBook) {
        readingTimer.pause();
        trackPage(book, true);
    }

    return (
        <View>
            <ReadingHeader />
            <PaperCard style={styles.card}>
                {reading ? (
                    <>
                        <CurrentReadingCard
                            reading={reading}
                            onPress={() => setShowingActions(true)}
                        />
                        {readingTimer.timer && (
                            <ReadingTimerRow
                                timer={readingTimer.timer}
                                onPause={readingTimer.pause}
                                onResume={readingTimer.resume}
                                onStop={() => stopTimer(reading)}
                                onExpand={() => router.push("/reading-timer")}
                            />
                        )}
                        {/* <ReadingStreakRow /> */}
                    </>
                ) : (
                    <View style={styles.emptyContainer}>
                        <Text style={styles.empty}>
                            Que lis-tu en ce moment ?
                        </Text>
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
                                variant={
                                    ideas.length > 0 ? "outline" : "filled"
                                }
                                onPress={searchBook}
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
                            // A running timer is stopped from its row, which asks for the page.
                            ...(readingTimer.timer
                                ? []
                                : [
                                      {
                                          label: "Lancer le chrono",
                                          icon: "timer-outline" as const,
                                          onPress: startTimer,
                                      },
                                  ]),
                            {
                                label: "Noter ma page",
                                icon: "bookmark-outline",
                                onPress: () => trackPage(reading, false),
                            },
                            ...readingStatus.actionsFor(reading, {
                                withSetAside: false,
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
                    timed={stoppingTimer}
                    onClose={() => setTrackingPage(null)}
                />
                <IdeaPickerModal
                    visible={pickingIdea}
                    ideas={ideas}
                    onClose={() => setPickingIdea(false)}
                />
                {userBookModals.modals}
                <AuthPromptModal
                    visible={showAuthPrompt}
                    onClose={() => setShowAuthPrompt(false)}
                    message="Connecte-toi pour suivre ta lecture du moment."
                />
            </PaperCard>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.blockLavender,
        borderWidth: 0.5,
        borderColor: Colors.blockPowder,
    },
    // Clear of the cat lying across the top edge.
    emptyContainer: {
        alignItems: "center",
        gap: Spacing.sm,
        paddingTop: Spacing.lg,
    },
    empty: {
        fontSize: FontSize.body,
        fontFamily: FontFamily.heading,
        textAlign: "center",
    },
    choices: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: Spacing.xs,
    },
});
