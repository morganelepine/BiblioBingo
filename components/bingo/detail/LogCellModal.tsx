import DateTimePicker, {
    DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { ModalSheet } from "../../ui/ModalSheet";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { useUpdateCell } from "../../../hooks/useBingos";
import {
    useAvailableJokerCount,
    useUseJokerCard,
} from "../../../hooks/useCards";
import { AppAlert } from "../../../lib/appAlert";
import { reportError } from "../../../lib/reportError";
import { BingoCell } from "../../../types";
import { StarPicker } from "./StarPicker";
import { BookSearchBar } from "../../books/BookSearchBar";

function formatDate(date: Date): string {
    return date.toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
}

interface LogCellModalProps {
    cell: BingoCell | null;
    onClose: () => void;
}

export function LogCellModal({ cell, onClose }: Readonly<LogCellModalProps>) {
    const updateCell = useUpdateCell();
    const jokerCount = useAvailableJokerCount();
    const useJokerCard = useUseJokerCard();
    const [bookTitle, setBookTitle] = useState("");
    const [bookAuthor, setBookAuthor] = useState("");
    const [coverUrl, setCoverUrl] = useState<string | undefined>(undefined);
    const [rating, setRating] = useState(0);
    const [readAt, setReadAt] = useState(new Date());
    const [showPicker, setShowPicker] = useState(false);
    const [showManual, setShowManual] = useState(false);
    const [manualUnlocked, setManualUnlocked] = useState(false);

    useEffect(() => {
        if (cell) {
            const title = cell.book_title ?? cell.suggested_book_title ?? "";
            setBookTitle(title);
            setBookAuthor(cell.book_author ?? cell.suggested_book_author ?? "");
            setCoverUrl(cell.cover_url ?? cell.suggested_cover_url);
            setRating(cell.book_rating ?? 0);
            setReadAt(cell.read_at ? new Date(cell.read_at) : new Date());
            setShowPicker(false);
            setShowManual(!!title);
            setManualUnlocked(!!title);
        }
    }, [cell?.id]);

    function handleUseJoker() {
        if (!cell) return;
        const remaining = jokerCount - 1;
        AppAlert.alert(
            "Utiliser un Joker ?",
            remaining > 0
                ? `Cette case sera cochée sans lecture.\nIl te restera encore ${remaining} joker${remaining > 1 ? "s" : ""}.`
                : "Cette case sera cochée sans lecture.\nC'est ton dernier joker.",
            [
                {
                    text: "Utiliser",
                    onPress: async () => {
                        try {
                            await useJokerCard.mutateAsync({ cell });
                            onClose();
                        } catch (error) {
                            reportError("Error using joker card:", error);
                            AppAlert.alert(
                                "Erreur",
                                "Impossible d'utiliser le joker.",
                            );
                        }
                    },
                },
                { text: "Annuler", style: "cancel" },
            ],
        );
    }

    async function handleSubmit() {
        if (!cell) return;
        if (!bookTitle.trim()) {
            AppAlert.alert(
                "Titre requis",
                "Renseigne au moins le titre du livre",
            );
            return;
        }

        try {
            await updateCell.mutateAsync({
                cell,
                completed: true,
                book_title: bookTitle.trim(),
                book_author: bookAuthor.trim() || undefined,
                cover_url: coverUrl,
                book_rating: rating > 0 ? rating : undefined,
                read_at: readAt.toISOString(),
            });
            onClose();
        } catch (error) {
            reportError("Error saving book entry:", error);
            AppAlert.alert("Erreur", "Impossible d'enregistrer le livre.");
        }
    }

    return (
        <ModalSheet
            visible={cell !== null}
            onClose={onClose}
            footer={
                <View style={styles.footer}>
                    {jokerCount > 0 && (
                        <TouchableOpacity
                            style={styles.jokerButton}
                            onPress={handleUseJoker}
                            disabled={useJokerCard.isPending}
                            accessibilityRole="button"
                            accessibilityLabel={`Utiliser un joker (${jokerCount} disponible${jokerCount > 1 ? "s" : ""})`}
                            accessibilityState={{
                                disabled: useJokerCard.isPending,
                            }}
                        >
                            <Text style={styles.jokerButtonText}>
                                🃏 Utiliser un joker
                            </Text>
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity
                        style={styles.submitButton}
                        onPress={handleSubmit}
                        disabled={updateCell.isPending}
                        accessibilityRole="button"
                        accessibilityLabel="Valider la lecture"
                        accessibilityState={{ disabled: updateCell.isPending }}
                    >
                        {updateCell.isPending ? (
                            <ActivityIndicator color={Colors.onPrimary} />
                        ) : (
                            <Text style={styles.submitText}>Valider</Text>
                        )}
                    </TouchableOpacity>
                </View>
            }
        >
            <ScrollView
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
            >
                <Text style={styles.title}>
                    {cell?.themes?.label ?? "Case"}
                </Text>

                <BookSearchBar
                    key={cell?.id}
                    onSelect={(title, author, coverUrl) => {
                        setBookTitle(title);
                        setBookAuthor(author);
                        setCoverUrl(coverUrl);
                        setShowManual(true);
                        setManualUnlocked(true);
                    }}
                    onNoResults={(query) => {
                        setBookTitle((prev) => prev || query);
                        setShowManual(true);
                        setManualUnlocked(true);
                    }}
                    onScanNotFound={() => {
                        setShowManual(true);
                        setManualUnlocked(true);
                    }}
                />

                {manualUnlocked && (
                    <TouchableOpacity
                        onPress={() => setShowManual((v) => !v)}
                        accessibilityRole="button"
                        accessibilityLabel={
                            showManual
                                ? "Masquer les champs"
                                : "Renseigner le livre manuellement"
                        }
                        accessibilityState={{ expanded: showManual }}
                        style={styles.toggleManual}
                    >
                        <Text style={styles.toggleManualText}>
                            {showManual
                                ? "— Masquer les champs"
                                : "+ Renseigner le livre manuellement"}
                        </Text>
                    </TouchableOpacity>
                )}

                {showManual && (
                    <>
                        <Text style={styles.fieldLabel}>Titre du livre *</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Ex : La Nuit des temps"
                            placeholderTextColor={`${Colors.ink}55`}
                            value={bookTitle}
                            onChangeText={(text) => {
                                setBookTitle(text);
                                setCoverUrl(undefined);
                            }}
                            accessibilityLabel="Titre du livre"
                        />

                        <Text style={styles.fieldLabel}>Auteur·ice</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="Ex : René Barjavel"
                            placeholderTextColor={`${Colors.ink}55`}
                            value={bookAuthor}
                            onChangeText={(text) => {
                                setBookAuthor(text);
                                setCoverUrl(undefined);
                            }}
                            accessibilityLabel="Auteur ou autrice"
                        />
                    </>
                )}

                <Text style={styles.fieldLabel}>Ma note</Text>
                <StarPicker value={rating} onChange={setRating} />

                <Text style={styles.fieldLabel}>Date de lecture</Text>
                <TouchableOpacity
                    style={styles.dateButton}
                    onPress={() => setShowPicker((v) => !v)}
                    accessibilityRole="button"
                    accessibilityLabel={`Date de lecture : ${formatDate(readAt)}`}
                >
                    <Text style={styles.dateButtonText}>
                        {formatDate(readAt)}
                    </Text>
                </TouchableOpacity>
                {showPicker && (
                    <DateTimePicker
                        value={readAt}
                        mode="date"
                        display={Platform.OS === "ios" ? "spinner" : "default"}
                        onChange={(_: DateTimePickerEvent, date?: Date) => {
                            if (Platform.OS === "android") setShowPicker(false);
                            if (date) setReadAt(date);
                        }}
                        maximumDate={new Date()}
                        locale="fr-FR"
                    />
                )}
            </ScrollView>
        </ModalSheet>
    );
}

const styles = StyleSheet.create({
    content: {
        paddingHorizontal: Spacing.lg,
        gap: Spacing.xxs,
        paddingBottom: Spacing.xl,
    },
    title: {
        fontSize: FontSize.bodyLg,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
        letterSpacing: -0.16,
        marginBottom: Spacing.xs,
    },
    toggleManual: {
        alignSelf: "flex-start",
        marginTop: Spacing.xs,
    },
    toggleManualText: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodyXs,
        color: Colors.inkSubtle,
    },
    fieldLabel: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.medium,
        color: Colors.ink,
        textTransform: "uppercase",
        letterSpacing: 0.6,
        marginTop: Spacing.sm,
    },
    input: {
        backgroundColor: Colors.surfaceSoft,
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm + 2,
        fontSize: FontSize.body,
        color: Colors.ink,
    },
    dateButton: {
        backgroundColor: Colors.surfaceSoft,
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm + 2,
    },
    dateButtonText: {
        fontSize: FontSize.body,
        color: Colors.ink,
    },
    footer: {
        gap: Spacing.sm,
    },
    jokerButton: {
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.sm,
        alignItems: "center",
    },
    jokerButtonText: {
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.medium,
        color: Colors.ink,
    },
    submitButton: {
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.sm,
        alignItems: "center",
    },
    submitText: {
        color: Colors.onPrimary,
        fontSize: FontSize.button,
        fontWeight: FontWeight.semibold,
        letterSpacing: -0.2,
    },
});
