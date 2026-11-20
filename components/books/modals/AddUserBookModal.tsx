import { useEffect } from "react";
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import {
    useAddUserBook,
    useUpdateUserBook,
} from "../../../hooks/books/useUserBooks";
import { useBookFormFields } from "../../../hooks/books/useBookFormFields";
import { reportError } from "../../../lib/reportError";
import { UserBook, UserBookStatus } from "../../../types";
import { ModalSheet } from "../../ui/ModalSheet";
import { BookFormFields } from "../forms/BookFormFields";
import { bookFormStyles as styles } from "../forms/bookFormLayout";

const HEADING: Record<UserBookStatus, { create: string; edit: string }> = {
    read: {
        create: "Livre lu mais qui ne rentre pas dans une grille",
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
    const form = useBookFormFields();

    const status = config?.status ?? "read";
    const userBook = config?.userBook ?? null;
    const isPending =
        form.isImporting || addUserBook.isPending || updateUserBook.isPending;

    useEffect(() => {
        if (!config) return;
        form.reset(userBook, status === "idea" || !!userBook?.book_title);
    }, [config, userBook]);

    async function handleSubmit(assignAfter: boolean) {
        if (!config) return;
        if (!form.bookTitle.trim()) {
            Alert.alert("Titre requis", "Renseigne au moins le titre du livre");
            return;
        }

        try {
            const bookId = await form.resolveBookId();
            const saved = userBook
                ? await updateUserBook.mutateAsync({
                      id: userBook.id,
                      book_id: bookId,
                      book_title: form.bookTitle.trim(),
                      book_author: form.bookAuthor.trim() || null,
                      cover_url: form.coverUrl ?? null,
                      book_rating:
                          status === "read" && form.rating > 0
                              ? form.rating
                              : null,
                      book_note:
                          status === "read" ? form.note.trim() || null : null,
                      read_at:
                          status === "read" ? form.readAt.toISOString() : null,
                  })
                : await addUserBook.mutateAsync({
                      status,
                      book_id: bookId,
                      book_title: form.bookTitle.trim(),
                      book_author: form.bookAuthor.trim() || undefined,
                      cover_url: form.coverUrl,
                      book_rating:
                          status === "read" && form.rating > 0
                              ? form.rating
                              : undefined,
                      book_note:
                          status === "read"
                              ? form.note.trim() || undefined
                              : undefined,
                      read_at:
                          status === "read"
                              ? form.readAt.toISOString()
                              : undefined,
                  });

            if (assignAfter) {
                onSavedForAssign?.(saved);
            } else {
                onClose();
            }
        } catch (error) {
            reportError("Error saving user book:", error);
            Alert.alert("Erreur", "Impossible d'enregistrer le livre.");
        }
    }

    const heading = HEADING[status][userBook ? "edit" : "create"];

    return (
        <ModalSheet
            visible={config !== null}
            onClose={onClose}
            footer={
                <View style={localStyles.footer}>
                    {!userBook && status === "idea" && (
                        <TouchableOpacity
                            style={localStyles.secondaryButton}
                            onPress={() => handleSubmit(true)}
                            disabled={isPending}
                            accessibilityRole="button"
                            accessibilityLabel="Enregistrer et assigner à une case"
                            accessibilityState={{ disabled: isPending }}
                        >
                            <Text style={localStyles.secondaryButtonText}>
                                Enregistrer et assigner à une case
                            </Text>
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity
                        style={localStyles.submitButton}
                        onPress={() => handleSubmit(false)}
                        disabled={isPending}
                        accessibilityRole="button"
                        accessibilityLabel="Enregistrer"
                        accessibilityState={{ disabled: isPending }}
                    >
                        {isPending ? (
                            <ActivityIndicator color={Colors.onPrimary} />
                        ) : (
                            <Text style={localStyles.submitText}>
                                Enregistrer
                            </Text>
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

                <BookFormFields
                    form={form}
                    searchBarKey={userBook?.id ?? status}
                    dateBounds={
                        status === "read"
                            ? { maximumDate: new Date() }
                            : undefined
                    }
                />
            </ScrollView>
        </ModalSheet>
    );
}

const localStyles = StyleSheet.create({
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
