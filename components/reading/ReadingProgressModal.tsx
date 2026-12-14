import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Spacing } from "../../constants/theme";
import { useSetReadingProgress } from "../../hooks/books/useUserBooks";
import { useReadingProgressFields } from "../../hooks/reading/useReadingProgressFields";
import { AppAlert } from "../../lib/appAlert";
import type { ReadingProgress } from "../../types";
import { formStyles } from "../ui/formStyles";
import { ModalSheet } from "../ui/ModalSheet";
import { SubmitButton } from "../ui/SubmitButton";
import { PageFields } from "./PageFields";

type Props = {
    reading: ReadingProgress | null;
    onClose: () => void;
};

/** Asks which page the reader is on, and the book's length if unknown. */
export function ReadingProgressModal({ reading, onClose }: Readonly<Props>) {
    const setProgress = useSetReadingProgress();
    const fields = useReadingProgressFields();

    useEffect(() => {
        if (reading) fields.reset(reading);
    }, [reading]);

    async function save() {
        if (!reading) return;
        const result = fields.pages();
        if ("error" in result || !result.pages) {
            AppAlert.alert(
                "Oups",
                "error" in result ? result.error : "Indique ta page.",
            );
            return;
        }
        try {
            await setProgress.mutateAsync({ id: reading.id, ...result.pages });
            onClose();
        } catch {
            AppAlert.alert("Erreur", "Impossible d'enregistrer ta page.");
        }
    }

    return (
        <ModalSheet visible={!!reading} onClose={onClose}>
            <View style={styles.content}>
                <Text style={formStyles.sheetTitle} accessibilityRole="header">
                    Où en es-tu&nbsp;?
                </Text>
                <PageFields fields={fields} autoFocus />
                <SubmitButton
                    label="Enregistrer"
                    accessibilityLabel="Enregistrer ma page"
                    onPress={save}
                    pending={setProgress.isPending}
                />
            </View>
        </ModalSheet>
    );
}

const styles = StyleSheet.create({
    content: { padding: Spacing.lg, gap: Spacing.sm },
});
