import { Alert } from "react-native";
import { reportError } from "../../lib/reportError";
import type { UserBook } from "../../types";
import { useCurrentReading, useSetReadingStatus } from "./useUserBooks";

/**
 * Starts an idea (asking first when it would replace the book in progress)
 * or sets the book in progress aside, back to the ideas.
 */
export function useReadingStatusActions() {
    const { data: current } = useCurrentReading();
    const setReadingStatus = useSetReadingStatus();

    async function run(book: UserBook, start: boolean, onDone?: () => void) {
        try {
            await setReadingStatus.mutateAsync({ id: book.id, start });
            onDone?.();
        } catch (error) {
            reportError("Error changing a reading's status:", error);
            Alert.alert(
                "Erreur",
                start
                    ? "Impossible de commencer cette lecture."
                    : "Impossible de mettre ce livre de côté.",
            );
        }
    }

    const start = (idea: UserBook, onStarted?: () => void) => {
        if (!current) {
            void run(idea, true, onStarted);
            return;
        }
        Alert.alert(
            "Changer de lecture",
            `« ${current.book_title} » retournera dans tes idées de lecture.`,
            [
                {
                    text: "Commencer",
                    onPress: () => void run(idea, true, onStarted),
                },
                { text: "Annuler", style: "cancel" },
            ],
        );
    };

    const setAside = (reading: UserBook, onDone?: () => void) =>
        void run(reading, false, onDone);

    return { start, setAside, isPending: setReadingStatus.isPending };
}
