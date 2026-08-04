import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { BingoCell } from "../../../types";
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
        <Modal
            visible={cell !== null}
            animationType="fade"
            transparent
            onRequestClose={onClose}
            accessibilityViewIsModal
            statusBarTranslucent
        >
            <TouchableOpacity
                style={styles.overlay}
                activeOpacity={1}
                onPress={onClose}
                accessibilityLabel="Fermer"
                accessibilityRole="button"
            >
                <TouchableOpacity activeOpacity={1}>
                    <View style={styles.card}>
                        <Text style={styles.theme}>
                            {cell?.themes?.label ?? "—"}
                        </Text>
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
                        {cell?.book_rating ? (
                            <View style={styles.stars}>
                                <Hearts rating={cell.book_rating} size="lg" />
                            </View>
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

                        {!readOnly && (
                            <View>
                                <View style={styles.separator} />
                                <View style={styles.actions}>
                                    <TouchableOpacity
                                        style={styles.actionButton}
                                        onPress={onMove}
                                        accessibilityRole="button"
                                        accessibilityLabel="Changer ce livre de case"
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
                </TouchableOpacity>
            </TouchableOpacity>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: `${Colors.overlayScrim}66`,
        alignItems: "center",
        justifyContent: "center",
        padding: Spacing.xl,
    },
    card: {
        backgroundColor: Colors.canvas,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        width: "100%",
        gap: Spacing.sm,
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
        fontWeight: FontWeight.medium,
        textTransform: "uppercase",
        letterSpacing: 0.5,
        textAlign: "center",
        marginBottom: Spacing.xs,
    },
    book: {
        textAlign: "center",
        fontSize: FontSize.bodyLg,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
    author: { fontSize: FontSize.bodySm, color: Colors.inkSecondary },
    stars: {
        flexDirection: "row",
        gap: Spacing.xxs,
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
