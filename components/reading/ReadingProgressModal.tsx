import { useEffect, useRef } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import { TextInput } from "../ui/TextInput";
import { Colors, FontSize, Spacing } from "../../constants/theme";
import { useSetReadingProgress } from "../../hooks/books/useUserBooks";
import { useReadingProgressFields } from "../../hooks/reading/useReadingProgressFields";
import {
    timerElapsedMs,
    timerSession,
    useReadingTimer,
} from "../../hooks/reading/useReadingTimer";
import { AppAlert } from "../../lib/appAlert";
import { formatDuration } from "../../lib/date";
import { plural } from "../../lib/plural";
import type { ReadingProgress } from "../../types";
import { formStyles } from "../ui/formStyles";
import { ModalSheet } from "../ui/ModalSheet";
import { SubmitButton } from "../ui/SubmitButton";
import { PageFields } from "./PageFields";

type Props = {
    reading: ReadingProgress | null;
    /** Opened by stopping the timer: the timed reading is saved with the page. */
    timed?: boolean;
    onClose: () => void;
};

/** Asks which page the reader is on, and the book's length if unknown. */
export function ReadingProgressModal({
    reading,
    timed = false,
    onClose,
}: Readonly<Props>) {
    const setProgress = useSetReadingProgress();
    const fields = useReadingProgressFields();
    const readingTimer = useReadingTimer(reading);
    const timer = timed ? readingTimer.timer : null;
    const pageInput = useRef<TextInput>(null);
    const focusDelay = useRef<ReturnType<typeof setTimeout>>(undefined);
    useEffect(() => () => clearTimeout(focusDelay.current), []);

    // Focused at once, Android shows the caret but not the keyboard: its
    // window isn't active yet when the sheet reports it is shown.
    function focusPage() {
        focusDelay.current = setTimeout(() => pageInput.current?.focus(), 150);
    }

    useEffect(() => {
        if (reading) fields.reset(reading);
    }, [reading]);

    async function save() {
        if (!reading) return;
        const result = fields.pages({ forwardOnly: true });
        if ("error" in result || !result.pages) {
            AppAlert.alert(
                "Oups",
                "error" in result ? result.error : "Indique ta page.",
            );
            return;
        }
        if (timer && result.pages.current_page < timer.start_page) {
            AppAlert.alert(
                "Oups",
                `Tu étais page ${timer.start_page} en lançant le chrono.`,
            );
            return;
        }
        const session = timer ? timerSession(timer) : null;
        try {
            await setProgress.mutateAsync({
                id: reading.id,
                ...result.pages,
                ...(session && { session }),
            });
            if (timer) readingTimer.discard();
            onClose();
        } catch {
            AppAlert.alert("Erreur", "Impossible d'enregistrer ta page.");
        }
    }

    // Live, from the page being typed: what this session read, since the
    // timer started or else since the page last noted.
    function sessionText() {
        const startPage = timer ? timer.start_page : reading?.current_page;
        const pages =
            fields.current && startPage != null
                ? Number(fields.current) - startPage
                : 0;
        const pagesText = pages > 0 ? plural(pages, "page") : null;
        if (!timer) {
            return pagesText
                ? `Tu as lu ${pagesText} durant cette session.`
                : null;
        }
        const duration = formatDuration(timerElapsedMs(timer) / 1000);
        return pagesText
            ? `Tu as lu ${pagesText} en ${duration} durant cette session.`
            : `Tu as lu ${duration} durant cette session.`;
    }

    const sessionLine = sessionText();

    function discardTimer() {
        readingTimer.discard();
        onClose();
    }

    return (
        <ModalSheet visible={!!reading} onClose={onClose} onShow={focusPage}>
            <View style={styles.content}>
                <Text style={formStyles.sheetTitle} accessibilityRole="header">
                    Où en es-tu&nbsp;?
                </Text>
                {sessionLine && (
                    <Text
                        style={styles.duration}
                        accessibilityLiveRegion="polite"
                    >
                        {sessionLine}
                    </Text>
                )}
                <PageFields fields={fields} pageRef={pageInput} />
                <SubmitButton
                    label="Enregistrer"
                    accessibilityLabel="Enregistrer ma page"
                    onPress={save}
                    pending={setProgress.isPending}
                />
                {timer && (
                    <TouchableOpacity
                        style={formStyles.link}
                        onPress={discardTimer}
                        accessibilityRole="button"
                        accessibilityLabel="Ne pas garder ce temps de lecture"
                    >
                        <Text style={formStyles.linkText}>
                            Ne pas garder ce temps
                        </Text>
                    </TouchableOpacity>
                )}
            </View>
        </ModalSheet>
    );
}

const styles = StyleSheet.create({
    content: { padding: Spacing.lg, gap: Spacing.sm },
    duration: { fontSize: FontSize.bodySm, color: Colors.inkSecondary },
});
