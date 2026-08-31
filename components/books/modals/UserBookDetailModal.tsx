import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Hearts } from "../../ui/Hearts";
import { ModalSheet } from "../../ui/ModalSheet";
import {
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
    BorderRadius,
} from "../../../constants/theme";
import { useDeleteUserBook } from "../../../hooks/books/useUserBooks";
import { reportError } from "../../../lib/reportError";
import { UserBook } from "../../../types";

function DetailRow({
    label,
    value,
}: Readonly<{ label: string; value: string }>) {
    return (
        <View style={styles.row}>
            <Text style={styles.rowLabel}>{label}</Text>
            <Text style={styles.rowValue}>{value}</Text>
        </View>
    );
}

type Props = {
    userBook: UserBook | null;
    linkedLabel?: string;
    onClose: () => void;
    onEdit: () => void;
    onApply: () => void;
};

export function UserBookDetailModal({
    userBook,
    linkedLabel,
    onClose,
    onEdit,
    onApply,
}: Readonly<Props>) {
    const deleteUserBook = useDeleteUserBook();

    async function handleDelete() {
        if (!userBook) return;
        Alert.alert("Supprimer", `Supprimer « ${userBook.book_title} » ?`, [
            {
                text: "Supprimer",
                onPress: async () => {
                    try {
                        await deleteUserBook.mutateAsync({
                            id: userBook.id,
                            status: userBook.status,
                            linked_cell_id: userBook.linked_cell_id,
                        });
                        onClose();
                    } catch (error) {
                        reportError("Error deleting user book:", error);
                        Alert.alert(
                            "Erreur",
                            "Impossible de supprimer ce livre.",
                        );
                    }
                },
            },
            { text: "Annuler", style: "cancel" },
        ]);
    }

    return (
        <ModalSheet visible={userBook !== null} onClose={onClose}>
            <ScrollView>
                <View style={styles.hero}>
                    <Text style={styles.heroTitle}>{userBook?.book_title}</Text>
                    {userBook?.status === "read" ? (
                        <Hearts rating={userBook?.book_rating} size="lg" />
                    ) : null}
                </View>

                <View style={styles.body}>
                    {userBook?.book_author ? (
                        <DetailRow
                            label="Auteur·ice"
                            value={userBook.book_author}
                        />
                    ) : null}
                    {userBook?.read_at ? (
                        <DetailRow
                            label="Lu le"
                            value={new Date(
                                userBook.read_at,
                            ).toLocaleDateString("fr-FR", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                            })}
                        />
                    ) : null}
                    {linkedLabel ? (
                        <DetailRow label="Associé à" value={linkedLabel} />
                    ) : null}

                    <View style={styles.separator} />
                    <View style={styles.actions}>
                        <TouchableOpacity
                            style={styles.actionButton}
                            onPress={onApply}
                            accessibilityRole="button"
                            accessibilityLabel="Assigner à une case"
                        >
                            <Ionicons
                                name="grid-outline"
                                size={14}
                                color={Colors.ink}
                            />
                            <Text style={styles.actionButtonText}>
                                Assigner
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.actionButton}
                            onPress={onEdit}
                            accessibilityRole="button"
                            accessibilityLabel="Modifier"
                        >
                            <Ionicons
                                name="refresh-outline"
                                size={14}
                                color={Colors.ink}
                            />
                            <Text style={styles.actionButtonText}>
                                Modifier
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={styles.actionButton}
                            onPress={handleDelete}
                            disabled={deleteUserBook.isPending}
                            accessibilityRole="button"
                            accessibilityLabel="Supprimer"
                            accessibilityState={{
                                disabled: deleteUserBook.isPending,
                            }}
                        >
                            <Ionicons
                                name="trash-outline"
                                size={14}
                                color={Colors.textOrange}
                            />
                            <Text
                                style={[
                                    styles.actionButtonText,
                                    styles.deleteText,
                                ]}
                            >
                                Supprimer
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </ScrollView>
        </ModalSheet>
    );
}

const styles = StyleSheet.create({
    hero: {
        backgroundColor: Colors.blockBlue,
        marginHorizontal: Spacing.lg,
        padding: Spacing.md,
        gap: Spacing.sm,
        borderRadius: BorderRadius.lg,
        alignItems: "center",
    },
    heroTitle: {
        textAlign: "center",
        fontSize: FontSize.headline,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },

    body: { padding: Spacing.lg, gap: Spacing.md },
    separator: {
        height: 1,
        backgroundColor: Colors.hairline,
        marginTop: Spacing.xs,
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
    actionButtonText: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.ink,
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
    deleteText: {
        color: Colors.textOrange,
    },
    row: { gap: 2 },
    rowLabel: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodyXs,
        color: Colors.inkFaint,
        textTransform: "uppercase",
        letterSpacing: 0.6,
    },
    rowValue: {
        fontSize: FontSize.body,
        color: Colors.ink,
        letterSpacing: -0.16,
    },
});
