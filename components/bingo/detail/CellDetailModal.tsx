import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../../ui/Text";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { getThemeColor } from "../../../lib/bingo";
import { BingoCell } from "../../../types";
import { BookPhoto } from "../../books/BookPhoto";
import { BookPageLink } from "../../books/BookPageLink";
import { CenteredModal } from "../../ui/CenteredModal";
import { paperStyles } from "../../ui/paperStyles";

const PHOTO_SIZE = { width: 136, height: 196 };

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
    const isJoker = cell?.completion_source === "joker";
    const color = getThemeColor(cell?.theme);

    return (
        <CenteredModal visible={cell !== null} onClose={onClose}>
            <View style={paperStyles.modal}>
                <BookPhoto
                    title={isJoker ? "Joker" : undefined}
                    coverUrl={isJoker ? undefined : cell?.cover_url}
                    isJoker={isJoker}
                    tapeColor={color}
                    position={cell?.position}
                    width={PHOTO_SIZE.width}
                    height={PHOTO_SIZE.height}
                />
                <Text style={[styles.theme, { backgroundColor: color }]}>
                    {cell?.theme?.label ?? "—"}
                </Text>
                {isJoker ? (
                    <Text style={styles.book}>
                        Case validée avec un joker
                    </Text>
                ) : (
                    <>
                        <View>
                            <Text style={styles.book}>{cell?.book_title}</Text>
                            {cell?.book_author ? (
                                <Text style={styles.author}>
                                    {cell.book_author}
                                </Text>
                            ) : null}
                        </View>
                        <BookPageLink
                            bookId={cell?.book_id}
                            onNavigate={onClose}
                        />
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
                                    isJoker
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
    theme: {
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
        textAlign: "center",
        borderRadius: BorderRadius.xs,
        overflow: "hidden",
        paddingVertical: Spacing.xxs,
        paddingHorizontal: Spacing.sm,
    },
    book: {
        textAlign: "center",
        fontSize: FontSize.body,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
    author: {
        fontSize: FontSize.bodyXs,
        color: Colors.inkSecondary,
        textAlign: "center",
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
    },
    actionText: {
        fontSize: FontSize.caption,
        color: Colors.ink,
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
    deleteText: {
        color: Colors.semanticError,
    },
});
