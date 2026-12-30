import { Alert } from "react-native";
import type { SheetAction } from "../../components/ui/ActionSheet";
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
                { text: "Annuler", style: "cancel" },
                {
                    text: "Commencer",
                    onPress: () => void run(idea, true, onStarted),
                },
            ],
        );
    };

    const setAside = (reading: UserBook, onDone?: () => void) =>
        void run(reading, false, onDone);

    /**
     * The status actions a book offers, worded the same everywhere: start an idea;
     * finish (via the caller's review form) or set aside the book in progress.
     * `onDone` runs once the status has changed. `withSetAside: false` leaves
     * setting aside to the book's page.
     */
    function actionsFor(
        book: UserBook,
        {
            onFinish,
            onDone,
            withSetAside = true,
        }: {
            onFinish: () => void;
            onDone?: () => void;
            withSetAside?: boolean;
        },
    ): SheetAction[] {
        if (book.status === "idea") {
            return [
                {
                    label: "Commencer la lecture",
                    icon: "book-outline",
                    onPress: () => start(book, onDone),
                },
            ];
        }
        if (book.status === "reading") {
            const finish: SheetAction = {
                label: "Je l'ai fini",
                icon: "checkmark",
                onPress: onFinish,
            };
            if (!withSetAside) return [finish];
            return [
                finish,
                {
                    label: "Mettre de côté",
                    icon: "pause-outline",
                    onPress: () => setAside(book, onDone),
                },
            ];
        }
        return [];
    }

    return {
        start,
        setAside,
        actionsFor,
        isPending: setReadingStatus.isPending,
    };
}
