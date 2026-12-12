import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { BingoCell } from "../../../types";
import { BookPageLink } from "../../books/BookPageLink";
import { CenteredModal } from "../../ui/CenteredModal";
import { Hearts } from "../../ui/Hearts";

interface CellDetailModalProps {
    cell: BingoCell | null;
    onClose: () => void;
    onMove?: () => void;
    onDelete?: () => void;
    readOnly?: boolean;
}

export function CellDetailModal({
    cell,
    onClose,
    onMove,
    onDelete,
    readOnly = false,
}: Readonly<CellDetailModalProps>) {
    return (
        <CenteredModal visible={cell !== null} onClose={onClose}>
            <View style={styles.card}>
                <Text style={styles.theme}>{cell?.theme?.label ?? "—"}</Text>
                {cell?.completion_source === "joker" ? (
                    <Text style={styles.book}>
                        🃏 Case validée avec un Joker
                    </Text>
                ) : (
                    <>
                        {cell?.cover_url ? (
                            <Image
                                source={{ uri: cell.cover_url }}
                                style={styles.cover}
                                contentFit="cover"
                                accessible={false}
                            />
                        ) : null}
                        <Text style={styles.book}>{cell?.book_title}</Text>
                        {cell?.book_author ? (
                            <Text style={styles.author}>
                                {cell.book_author}
                            </Text>
                        ) : null}
                        <BookPageLink
                            bookId={cell?.book_id}
                            onNavigate={onClose}
                        />
                        {cell?.book_rating ? (
                            <View style={styles.stars}>
                                <Hearts rating={cell.book_rating} size="lg" />
                            </View>
                        ) : null}
                        {cell?.book_note ? (
                            <Text style={styles.note}>
                                « {cell.book_note}&nbsp;»
                            </Text>
                        ) : null}
                        {cell?.read_at ? (
                            <Text style={styles.date}>
                                Lu le{" "}
                                {new Date(cell.read_at).toLocaleDateString(
                                    "fr-FR",
                                    {
                                        day: "numeric",
                                        month: "long",
                                        year: "numeric",
                                    },
                                )}
                            </Text>
                        ) : null}
                    </>
                )}

                {!readOnly && (
                    <View>
                        <View style={styles.separator} />
                        <View style={styles.actions}>
                            <TouchableOpacity
                                style={styles.actionButton}
                                onPress={onMove}
                                accessibilityRole="button"
                                accessibilityLabel={
                                    cell?.completion_source === "joker"
                                        ? "Changer ce joker de case"
                                        : "Changer ce livre de case"
                                }
                            >
                                <Ionicons
                                    name="swap-horizontal-outline"
                                    size={14}
                                    color={Colors.ink}
                                />
                                <Text style={styles.actionText}>
                                    Changer de case
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={styles.actionButton}
                                onPress={onDelete}
                                accessibilityRole="button"
                                accessibilityLabel="Supprimer la lecture"
                            >
                                <Ionicons
                                    name="trash-outline"
                                    size={14}
                                    color={Colors.semanticError}
                                />
                                <Text
                                    style={[
                                        styles.actionText,
                                        styles.deleteText,
                                    ]}
                                >
                                    Supprimer
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
            </View>
        </CenteredModal>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.canvas,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        width: "100%",
        gap: Spacing.xs,
        alignItems: "center",
    },
    cover: {
        width: 96,
        height: 144,
        borderRadius: BorderRadius.sm,
        backgroundColor: Colors.hairline,
        marginBottom: Spacing.xs,
    },
    theme: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkMuted,
        textTransform: "uppercase",
        letterSpacing: 0.5,
        textAlign: "center",
        marginBottom: Spacing.xs,
    },
    book: {
        textAlign: "center",
        fontSize: FontSize.body,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
    author: { fontSize: FontSize.bodySm, color: Colors.inkSecondary },
    stars: {
        flexDirection: "row",
        gap: Spacing.xxs,
        marginTop: Spacing.xs,
    },
    note: {
        fontSize: FontSize.bodyXs,
        fontStyle: "italic",
        color: Colors.inkSecondary,
        textAlign: "center",
        marginTop: Spacing.xs,
    },
    date: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkFaint,
        marginTop: Spacing.xs,
        letterSpacing: 0.3,
    },
    separator: {
        height: 1,
        backgroundColor: Colors.hairline,
        marginVertical: Spacing.md,
    },
    actions: {
        flexDirection: "row",
        justifyContent: "center",
        gap: Spacing.lg,
    },
    actionButton: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.xxs,
        opacity: 0.6,
    },
    actionText: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.ink,
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
    deleteText: {
        color: Colors.semanticError,
    },
});
