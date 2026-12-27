import { useEffect } from "react";
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from "react-native";
import { Text } from "../../ui/Text";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import {
    useAddUserBook,
    useFinishUserBook,
    useSetReadingProgress,
    useUpdateUserBook,
} from "../../../hooks/books/useUserBooks";
import { useBookFormFields } from "../../../hooks/books/useBookFormFields";
import { useReadingProgressFields } from "../../../hooks/reading/useReadingProgressFields";
import { getLocalToday, toLocalDateString } from "../../../lib/date";
import { reportError } from "../../../lib/reportError";
import { UserBook, UserBookStatus } from "../../../types";
import { ModalSheet } from "../../ui/ModalSheet";
import { PageFields } from "../../reading/PageFields";
import { BookFormFields } from "../forms/BookFormFields";
import { DateField } from "../forms/DateField";
import { bookFormStyles as styles } from "../forms/bookFormLayout";

const HEADING: Record<UserBookStatus, { create: string; edit: string }> = {
    read: {
        create: "Livre lu mais qui ne rentre pas dans une grille",
        edit: "Modifier le livre",
    },
    idea: { create: "Idée de lecture", edit: "Modifier l'idée" },
    reading: { create: "Ma lecture en cours", edit: "Modifier ma lecture" },
};

/** `{ status: "read", userBook: <book in progress> }` finishes that book. */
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
    const finishUserBook = useFinishUserBook();
    const setProgress = useSetReadingProgress();
    const form = useBookFormFields();
    const progress = useReadingProgressFields();

    const status = config?.status ?? "read";
    const userBook = config?.userBook ?? null;
    const finishing = status === "read" && userBook?.status === "reading";
    // Editing the book in progress also edits how far along it is.
    const editsProgress = status === "reading" && userBook !== null;
    const isPending =
        form.isImporting ||
        addUserBook.isPending ||
        updateUserBook.isPending ||
        finishUserBook.isPending ||
        setProgress.isPending;

    useEffect(() => {
        if (!config) return;
        form.reset(userBook, status !== "read" || !!userBook?.book_title);
        progress.reset(userBook);
    }, [config, userBook]);

    function finish(book: UserBook) {
        return finishUserBook.mutateAsync({
            id: book.id,
            book_rating: form.rating > 0 ? form.rating : null,
            book_note: form.note.trim() || null,
            read_at: form.readAt.toISOString(),
            ...(toLocalDateString(form.readAt) === getLocalToday() && {
                today: getLocalToday(),
            }),
        });
    }

    async function handleSubmit(assignAfter: boolean) {
        if (!config) return;
        if (!form.bookTitle.trim()) {
            Alert.alert("Titre requis", "Renseigne au moins le titre du livre");
            return;
        }
        const changed = editsProgress
            ? progress.changed()
            : { pages: false, startedAt: false };
        const pages = changed.pages ? progress.pages() : null;
        if (pages && "error" in pages) {
            Alert.alert("Oups", pages.error);
            return;
        }
        // Only what was changed: an unchanged page would log a reading day.
        const progressChanges = {
            ...(pages?.pages ?? {}),
            ...(changed.startedAt && {
                started_at: progress.startedAt.toISOString(),
            }),
        };

        try {
            if (finishing) {
                const finished = await finish(userBook);
                if (assignAfter) onSavedForAssign?.(finished);
                else onClose();
                return;
            }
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

            if (Object.keys(progressChanges).length > 0) {
                await setProgress.mutateAsync({
                    id: saved.id,
                    ...progressChanges,
                });
            }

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

    const heading = finishing
        ? "Alors, tu as aimé\u00A0?"
        : HEADING[status][userBook ? "edit" : "create"];
    const offersAssign = finishing || (!userBook && status === "idea");

    return (
        <ModalSheet
            visible={config !== null}
            onClose={onClose}
            footer={
                <View style={localStyles.footer}>
                    {offersAssign && (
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
                {finishing && (
                    <Text style={localStyles.finishedBook}>
                        {userBook.book_title}
                    </Text>
                )}

                <BookFormFields
                    form={form}
                    reviewOnly={finishing}
                    searchBarKey={userBook?.id ?? status}
                    dateBounds={
                        status === "read"
                            ? { maximumDate: new Date() }
                            : undefined
                    }
                />

                {editsProgress && (
                    <>
                        <PageFields fields={progress} />
                        <DateField
                            label="Date de début"
                            value={progress.startedAt}
                            onChange={progress.setStartedAt}
                            open={progress.showStartPicker}
                            setOpen={progress.setShowStartPicker}
                            maximumDate={new Date()}
                        />
                    </>
                )}
            </ScrollView>
        </ModalSheet>
    );
}

const localStyles = StyleSheet.create({
    finishedBook: {
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
        marginBottom: Spacing.sm,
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
