import { Fragment, useEffect } from "react";
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from "react-native";
import { CardIcon, JOKER_CARD } from "../../ui/CardIcon";
import { ModalSheet } from "../../ui/ModalSheet";
import { Text } from "../../ui/Text";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { useUpdateCell } from "../../../hooks/bingos/useBingos";
import { useLetterWarning } from "../../../hooks/bingos/useLetterWarning";
import { useBookFormFields } from "../../../hooks/books/useBookFormFields";
import {
    useAvailableJokerCount,
    useConfirmUseJokerCard,
} from "../../../hooks/profile/useCards";
import { cellKey, getBingoStartDate, getThemeColor } from "../../../lib/bingo";
import { getGridDateBounds } from "../../../lib/date";
import { reportError } from "../../../lib/reportError";
import { Bingo, BingoCell } from "../../../types";
import { BookFormFields } from "../../books/forms/BookFormFields";
import { CellCardIdeas } from "./CellCardIdeas";
import { CellCommunityBooks } from "./CellCommunityBooks";
import { bookFormStyles as styles } from "../../books/forms/bookFormLayout";

interface LogCellModalProps {
    cell: BingoCell | null;
    onClose: () => void;
    // Its dates bound the date picker
    bingo?: Pick<
        Bingo,
        | "valid_from"
        | "valid_until"
        | "created_at"
        | "cells"
        | "grid_size"
        | "kind"
    >;
}

export function LogCellModal({
    cell,
    onClose,
    bingo,
}: Readonly<LogCellModalProps>) {
    const updateCell = useUpdateCell();
    const getLetterWarning = useLetterWarning();
    const jokerCount = useAvailableJokerCount();
    const useJokerCard = useConfirmUseJokerCard();
    const dateBounds = getGridDateBounds(
        bingo && getBingoStartDate(bingo),
        bingo?.valid_until,
    );
    const form = useBookFormFields();
    const isSaving = form.isImporting || updateCell.isPending;

    useEffect(() => {
        if (!cell) return;
        const title = cell.book_title ?? cell.suggested_book_title ?? "";
        form.reset(
            {
                book_id: cell.book_title
                    ? cell.book_id
                    : cell.suggested_book_id,
                book_title: title,
                book_author: cell.book_author ?? cell.suggested_book_author,
                cover_url: cell.cover_url ?? cell.suggested_cover_url,
                book_rating: cell.book_rating,
                book_note: cell.book_note,
                read_at: cell.read_at,
            },
            !!title,
        );
    }, [cell && cellKey(cell)]);

    function handleUseJoker() {
        if (!cell) return;
        useJokerCard.confirm(cell, onClose);
    }

    function handleSubmit() {
        if (!cell) return;
        if (!form.bookTitle.trim()) {
            Alert.alert("Titre requis", "Renseigne au moins le titre du livre");
            return;
        }

        // Editing a note or a rating shouldn't question an author already accepted.
        const isSameAuthor =
            cell.completed &&
            (cell.book_author ?? "") === form.bookAuthor.trim();
        const warning = isSameAuthor
            ? undefined
            : getLetterWarning(cell, {
                  book_title: form.bookTitle.trim(),
                  book_author: form.bookAuthor,
              });
        if (!warning) {
            save(cell);
            return;
        }
        Alert.alert("Est-ce la bonne lettre\u00A0?", warning, [
            { text: "Modifier", style: "cancel" },
            { text: "Valider quand même", onPress: () => save(cell) },
        ]);
    }

    async function save(cell: BingoCell) {
        try {
            await updateCell.mutateAsync({
                cell,
                book_id: await form.resolveBookId(),
                book_title: form.bookTitle.trim(),
                book_author: form.bookAuthor.trim() || undefined,
                cover_url: form.coverUrl,
                book_rating: form.rating > 0 ? form.rating : undefined,
                // Explicit null (not undefined) so clearing the text on an edit actually clears book_note in the update.
                // Undefined keys are dropped before the request and would leave the previous value untouched.
                book_note: form.note.trim() || null,
                read_at: form.readAt.toISOString(),
            });
            onClose();
        } catch (error) {
            reportError("Error saving book entry:", error);
            Alert.alert("Erreur", "Impossible d'enregistrer le livre.");
        }
    }

    return (
        <ModalSheet
            visible={cell !== null}
            onClose={onClose}
            footer={
                <View style={localStyles.footer}>
                    <TouchableOpacity
                        style={localStyles.submitButton}
                        onPress={handleSubmit}
                        disabled={isSaving}
                        accessibilityRole="button"
                        accessibilityLabel="Valider la lecture"
                        accessibilityState={{
                            disabled: isSaving,
                            busy: isSaving,
                        }}
                    >
                        {isSaving ? (
                            <ActivityIndicator color={Colors.onPrimary} />
                        ) : (
                            <Text style={localStyles.submitText}>Valider</Text>
                        )}
                    </TouchableOpacity>
                    {jokerCount > 0 && (
                        <TouchableOpacity
                            style={localStyles.jokerButton}
                            onPress={handleUseJoker}
                            disabled={useJokerCard.isPending}
                            accessibilityRole="button"
                            accessibilityLabel={`Utiliser un joker (${jokerCount} disponible${jokerCount > 1 ? "s" : ""})`}
                            accessibilityState={{
                                disabled: useJokerCard.isPending,
                            }}
                        >
                            <CardIcon
                                cardType={JOKER_CARD}
                                size={36}
                                tintColor={Colors.ink}
                            />
                            <Text style={localStyles.jokerText}>Joker</Text>
                        </TouchableOpacity>
                    )}
                </View>
            }
        >
            <ScrollView
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
            >
                <Text
                    style={[
                        styles.title,
                        localStyles.theme,
                        { backgroundColor: getThemeColor(cell?.theme) },
                    ]}
                    accessibilityRole="header"
                >
                    {cell?.theme?.label ?? "Case"}
                </Text>

                <BookFormFields
                    form={form}
                    searchBarKey={cell ? cellKey(cell) : undefined}
                    dateBounds={dateBounds}
                    ideas={
                        cell &&
                        bingo &&
                        !cell.completed && (
                            <Fragment key={cellKey(cell)}>
                                <CellCommunityBooks
                                    themeId={cell.theme_id}
                                    tapeColor={getThemeColor(cell.theme)}
                                    onPick={(book) => {
                                        form.selectEntry(book);
                                        form.setShowManual(true);
                                    }}
                                    onNavigate={onClose}
                                />
                                <CellCardIdeas
                                    cell={cell}
                                    bingo={bingo}
                                    onPlayed={onClose}
                                />
                            </Fragment>
                        )
                    }
                />
            </ScrollView>
        </ModalSheet>
    );
}

const localStyles = StyleSheet.create({
    footer: {
        gap: Spacing.sm,
        flexDirection: "row",
    },
    jokerButton: {
        borderWidth: 1,
        borderColor: Colors.ink,
        borderRadius: BorderRadius.pill,
        paddingHorizontal: Spacing.md,
        flexDirection: "row",
        gap: Spacing.xs,
        alignItems: "center",
    },
    jokerText: {
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
    },
    theme: {
        borderRadius: BorderRadius.sm,
        overflow: "hidden",
        paddingVertical: Spacing.md,
        paddingHorizontal: Spacing.sm,
        textAlign: "center",
    },
    submitButton: {
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.sm,
        alignItems: "center",
        justifyContent: "center",
        flex: 1,
    },
    submitText: {
        color: Colors.onPrimary,
        fontSize: FontSize.button,
        fontWeight: FontWeight.semibold,
        letterSpacing: -0.2,
    },
});
