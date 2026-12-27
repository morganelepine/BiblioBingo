import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "../ui/Text";
import { TextInput } from "../ui/TextInput";
import { Colors, FontSize, Spacing } from "../../constants/theme";
import { useBooksQuery } from "../../hooks/books/useBooks";
import { useUserBooksQuery } from "../../hooks/books/useUserBooks";
import { useLateDay } from "../../hooks/reading/useReadingStreak";
import { AppAlert } from "../../lib/appAlert";
import { normalizeReadBooks, uniqueBooks } from "../../lib/stats";
import { formStyles } from "../ui/formStyles";
import { ModalSheet } from "../ui/ModalSheet";
import { PillButton } from "../ui/PillButton";
import { SubmitButton } from "../ui/SubmitButton";
import type { MonthDay } from "./monthDays";

// SMALLINT, as the API checks.
const MAX_PAGES = 32767;
const BOOK_CHOICES = 4;

type BookChoice = { book_title: string; cover_url: string | null };

/** Under a tapped past day: add a forgotten reading, or remove one added. */
export function LateDayActions({ day }: Readonly<{ day: MonthDay }>) {
    const [open, setOpen] = useState(false);
    const { remove } = useLateDay();

    if (day.addedLater) {
        return (
            <View style={styles.action}>
                <PillButton
                    label="Retirer cette lecture"
                    variant="outline"
                    icon="trash-outline"
                    disabled={remove.isPending}
                    onPress={() =>
                        remove.mutate(
                            { day: day.key },
                            {
                                onError: () =>
                                    AppAlert.alert(
                                        "Erreur",
                                        "Impossible de retirer cette lecture.",
                                    ),
                            },
                        )
                    }
                    accessibilityLabel={`Retirer la lecture ajoutée le ${day.label}`}
                />
            </View>
        );
    }
    // Today is checked in from the reading corner, and counts in the streak.
    if (day.pages !== undefined || day.isToday || day.isFuture) return null;

    return (
        <View style={styles.action}>
            <PillButton
                label="Ajouter une lecture oubliée"
                variant="outline"
                icon="add"
                onPress={() => setOpen(true)}
                accessibilityLabel={`Ajouter une lecture oubliée le ${day.label}`}
            />
            <LateDayModal
                day={open ? day : null}
                onClose={() => setOpen(false)}
            />
        </View>
    );
}

/** The books likely read that day: the ones finished on or after it. */
function useBookChoices(dayKey: string | undefined): BookChoice[] {
    const { data: books } = useBooksQuery();
    const { data: userBooks } = useUserBooksQuery();
    return useMemo(() => {
        if (!dayKey) return [];
        const current = (userBooks ?? []).filter((b) => b.status === "reading");
        const after = uniqueBooks(normalizeReadBooks(books, userBooks))
            .filter((b) => b.read_at && b.read_at.slice(0, 10) >= dayKey)
            .sort((a, b) => (a.read_at ?? "").localeCompare(b.read_at ?? ""));
        const byTitle = new Map<string, BookChoice>();
        for (const b of [...after, ...current]) {
            if (byTitle.has(b.book_title)) continue;
            byTitle.set(b.book_title, {
                book_title: b.book_title,
                cover_url: b.cover_url ?? null,
            });
        }
        return [...byTitle.values()].slice(0, BOOK_CHOICES);
    }, [books, userBooks, dayKey]);
}

function LateDayModal({
    day,
    onClose,
}: Readonly<{ day: MonthDay | null; onClose: () => void }>) {
    const { add } = useLateDay();
    const [pages, setPages] = useState("");
    const [book, setBook] = useState<BookChoice | null>(null);
    const choices = useBookChoices(day?.key);

    function close() {
        setPages("");
        setBook(null);
        onClose();
    }

    async function save() {
        if (!day) return;
        const count = pages.trim() ? Number(pages) : 0;
        if (!Number.isInteger(count) || count > MAX_PAGES) {
            AppAlert.alert("Oups", "Indique un nombre de pages valide.");
            return;
        }
        try {
            await add.mutateAsync({ day: day.key, pages: count, ...book });
            close();
        } catch {
            AppAlert.alert("Erreur", "Impossible d'ajouter cette lecture.");
        }
    }

    return (
        <ModalSheet visible={!!day} onClose={close}>
            <View style={styles.content}>
                <Text style={formStyles.sheetTitle} accessibilityRole="header">
                    Lecture du {day?.label}
                </Text>
                <Text style={styles.hint}>
                    Elle compte dans tes pages, pas dans ta série.
                </Text>
                <View style={styles.field}>
                    <Text style={formStyles.fieldLabel}>Pages lues</Text>
                    <TextInput
                        style={formStyles.input}
                        value={pages}
                        onChangeText={(text) =>
                            setPages(text.replace(/\D/g, ""))
                        }
                        placeholder="Facultatif"
                        placeholderTextColor={Colors.inkSubtle}
                        keyboardType="number-pad"
                        maxLength={5}
                        accessibilityLabel="Pages lues, facultatif"
                    />
                </View>
                {choices.length > 0 && (
                    <View style={styles.field}>
                        <Text style={formStyles.fieldLabel}>
                            Livre (facultatif)
                        </Text>
                        <View
                            style={styles.choices}
                            accessibilityRole="radiogroup"
                        >
                            {choices.map((choice) => {
                                const selected =
                                    book?.book_title === choice.book_title;
                                return (
                                    <PillButton
                                        key={choice.book_title}
                                        label={choice.book_title}
                                        variant={
                                            selected ? "filled" : "outline"
                                        }
                                        onPress={() =>
                                            setBook(selected ? null : choice)
                                        }
                                        accessibilityRole="radio"
                                        accessibilityState={{
                                            checked: selected,
                                        }}
                                    />
                                );
                            })}
                        </View>
                    </View>
                )}
                <SubmitButton
                    label="Ajouter"
                    accessibilityLabel={`Ajouter la lecture du ${day?.label ?? ""}`}
                    onPress={save}
                    pending={add.isPending}
                />
            </View>
        </ModalSheet>
    );
}

const styles = StyleSheet.create({
    action: { alignItems: "center" },
    content: { padding: Spacing.lg, gap: Spacing.sm },
    hint: { fontSize: FontSize.bodySm, color: Colors.inkSecondary },
    field: { gap: Spacing.xxs },
    choices: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs },
});
