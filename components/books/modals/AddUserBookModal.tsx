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
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import {
    useAddUserBook,
    useUpdateUserBook,
} from "../../../hooks/books/useUserBooks";
import { AppAlert } from "../../../lib/appAlert";
import { reportError } from "../../../lib/reportError";
import { UserBook, UserBookStatus } from "../../../types";
import { StarPicker } from "../../bingo/detail/StarPicker";
import { ModalSheet } from "../../ui/ModalSheet";
import { BookSearchBar } from "../search/BookSearchBar";

function formatDate(date: Date): string {
    return date.toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
}

const HEADING: Record<UserBookStatus, { create: string; edit: string }> = {
    read: {
        create: "Livre lu mais qui ne rentre pour le moment dans aucune grille",
        edit: "Modifier le livre",
    },
    idea: { create: "Idée de lecture", edit: "Modifier l'idée" },
};

export type AddUserBookConfig = {
    status: UserBookStatus;
    userBook: UserBook | null;
};

type Props = {
    config: AddUserBookConfig | null;
    onClose: () => void;
    onSavedForAssign?: (book: UserBook) => void;
};

export function AddUserBookModal({
    config,
    onClose,
    onSavedForAssign,
}: Readonly<Props>) {
    const addUserBook = useAddUserBook();
    const updateUserBook = useUpdateUserBook();
    const [bookTitle, setBookTitle] = useState("");
    const [bookAuthor, setBookAuthor] = useState("");
    const [coverUrl, setCoverUrl] = useState<string | undefined>(undefined);
    const [rating, setRating] = useState(0);
    const [readAt, setReadAt] = useState(new Date());
    const [showPicker, setShowPicker] = useState(false);
    const [showManual, setShowManual] = useState(false);
    const [manualUnlocked, setManualUnlocked] = useState(false);

    const status = config?.status ?? "read";
    const userBook = config?.userBook ?? null;
    const isPending = addUserBook.isPending || updateUserBook.isPending;

    useEffect(() => {
        if (!config) return;
        setBookTitle(userBook?.book_title ?? "");
        setBookAuthor(userBook?.book_author ?? "");
        setCoverUrl(userBook?.cover_url);
        setRating(userBook?.book_rating ?? 0);
        setReadAt(userBook?.read_at ? new Date(userBook.read_at) : new Date());
        setShowPicker(false);
        setShowManual(!!userBook?.book_title);
        setManualUnlocked(!!userBook?.book_title);
    }, [config, userBook]);

    async function handleSubmit(assignAfter: boolean) {
        if (!config) return;
        if (!bookTitle.trim()) {
            AppAlert.alert(
                "Titre requis",
                "Renseigne au moins le titre du livre",
            );
            return;
        }

        try {
            const saved = userBook
                ? await updateUserBook.mutateAsync({
                      id: userBook.id,
                      book_title: bookTitle.trim(),
                      book_author: bookAuthor.trim() || null,
                      cover_url: coverUrl ?? null,
                      book_rating:
                          status === "read" && rating > 0 ? rating : null,
                      read_at: status === "read" ? readAt.toISOString() : null,
                  })
                : await addUserBook.mutateAsync({
                      status,
                      book_title: bookTitle.trim(),
                      book_author: bookAuthor.trim() || undefined,
                      cover_url: coverUrl,
                      book_rating:
                          status === "read" && rating > 0 ? rating : undefined,
                      read_at:
                          status === "read" ? readAt.toISOString() : undefined,
                  });

            if (assignAfter) {
                onSavedForAssign?.(saved);
            } else {
                onClose();
            }
        } catch (error) {
            reportError("Error saving user book:", error);
            AppAlert.alert("Erreur", "Impossible d'enregistrer le livre.");
        }
    }

    const heading = HEADING[status][userBook ? "edit" : "create"];

    return (
        <ModalSheet
            visible={config !== null}
            onClose={onClose}
            footer={
                <View style={styles.footer}>
                    {!userBook && status === "idea" && (
                        <TouchableOpacity
                            style={styles.secondaryButton}
                            onPress={() => handleSubmit(true)}
                            disabled={isPending}
                            accessibilityRole="button"
                            accessibilityLabel="Enregistrer et assigner à une case"
                            accessibilityState={{ disabled: isPending }}
                        >
                            <Text style={styles.secondaryButtonText}>
                                Enregistrer et assigner à une case
                            </Text>
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity
                        style={styles.submitButton}
                        onPress={() => handleSubmit(false)}
                        disabled={isPending}
                        accessibilityRole="button"
                        accessibilityLabel="Enregistrer"
                        accessibilityState={{ disabled: isPending }}
                    >
                        {isPending ? (
                            <ActivityIndicator color={Colors.onPrimary} />
                        ) : (
                            <Text style={styles.submitText}>Enregistrer</Text>
                        )}
                    </TouchableOpacity>
                </View>
            }
        >
            <ScrollView
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
            >
                <Text style={styles.title}>{heading}</Text>

                <BookSearchBar
                    key={userBook?.id ?? status}
                    onSelect={(title, author, cover) => {
                        setBookTitle(title);
                        setBookAuthor(author);
                        setCoverUrl(cover);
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

                {status === "read" && (
                    <>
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
                                display={
                                    Platform.OS === "ios"
                                        ? "spinner"
                                        : "default"
                                }
                                onChange={(
                                    _: DateTimePickerEvent,
                                    date?: Date,
                                ) => {
                                    if (Platform.OS === "android")
                                        setShowPicker(false);
                                    if (date) setReadAt(date);
                                }}
                                maximumDate={new Date()}
                                locale="fr-FR"
                            />
                        )}
                    </>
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
    },
    secondaryButton: {
        borderWidth: 1,
        borderColor: Colors.ink,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.sm,
        alignItems: "center",
    },
    secondaryButtonText: {
        color: Colors.ink,
        fontSize: FontSize.button,
        fontWeight: FontWeight.semibold,
    },
});
