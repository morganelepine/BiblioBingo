import { Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BookPageLink } from "../BookPageLink";
import { Hearts } from "../../ui/Hearts";
import { ModalSheet } from "../../ui/ModalSheet";
import { DetailRow } from "../../ui/DetailRow";
import { Colors } from "../../../constants/theme";
import { useDeleteUserBook } from "../../../hooks/books/useUserBooks";
import { formatLongDate } from "../../../lib/date";
import { reportError } from "../../../lib/reportError";
import { UserBook } from "../../../types";
import { bookDetailStyles as styles } from "./bookDetailLayout";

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
                    <BookPageLink
                        bookId={userBook?.book_id}
                        onNavigate={onClose}
                    />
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
                            value={formatLongDate(userBook.read_at)}
                        />
                    ) : null}
                    {linkedLabel ? (
                        <DetailRow label="Associé à" value={linkedLabel} />
                    ) : null}
                    {userBook?.status === "read" && userBook?.book_note ? (
                        <DetailRow
                            label="Ma note privée"
                            value={userBook.book_note}
                            quote
                        />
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
