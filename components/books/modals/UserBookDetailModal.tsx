import type { ComponentProps } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Hearts } from "../../ui/Hearts";
import { ModalSheet } from "../../ui/ModalSheet";
import { DetailRow } from "../../ui/DetailRow";
import { Colors } from "../../../constants/theme";
import { useConfirmDeleteUserBook } from "../../../hooks/books/useConfirmDeleteUserBook";
import { useReadingStatusActions } from "../../../hooks/books/useReadingStatusActions";
import { formatLongDate } from "../../../lib/date";
import { UserBook } from "../../../types";
import { bookDetailStyles as styles } from "./bookDetailLayout";

type Props = {
    userBook: UserBook | null;
    linkedLabel?: string;
    onClose: () => void;
    onEdit: () => void;
    onApply: () => void;
    /** Opens the review form that marks the book in progress as read. */
    onFinish: () => void;
};

export function UserBookDetailModal({
    userBook,
    linkedLabel,
    onClose,
    onEdit,
    onApply,
    onFinish,
}: Readonly<Props>) {
    const deleteUserBook = useConfirmDeleteUserBook();
    const readingStatus = useReadingStatusActions();

    function handleDelete() {
        if (userBook) deleteUserBook.confirm(userBook, onClose);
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
                            value={formatLongDate(userBook.read_at)}
                        />
                    ) : null}
                    {userBook?.status === "reading" ? (
                        <DetailRow label="Statut" value="En cours de lecture" />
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
                        {userBook?.status === "idea" && (
                            <DetailAction
                                icon="book-outline"
                                label="Commencer"
                                a11yLabel="Commencer la lecture"
                                disabled={readingStatus.isPending}
                                onPress={() =>
                                    readingStatus.start(userBook, onClose)
                                }
                            />
                        )}
                        {userBook?.status === "reading" && (
                            <>
                                <DetailAction
                                    icon="checkmark"
                                    label="Fini"
                                    a11yLabel="Je l'ai fini"
                                    onPress={onFinish}
                                />
                                <DetailAction
                                    icon="pause-outline"
                                    label="De côté"
                                    a11yLabel="Mettre de côté, dans mes idées"
                                    disabled={readingStatus.isPending}
                                    onPress={() =>
                                        readingStatus.setAside(
                                            userBook,
                                            onClose,
                                        )
                                    }
                                />
                            </>
                        )}
                        <DetailAction
                            icon="grid-outline"
                            label="Assigner"
                            a11yLabel="Assigner à une case"
                            onPress={onApply}
                        />
                        <DetailAction
                            icon="refresh-outline"
                            label="Modifier"
                            onPress={onEdit}
                        />
                        <DetailAction
                            icon="trash-outline"
                            label="Supprimer"
                            destructive
                            disabled={deleteUserBook.isPending}
                            onPress={handleDelete}
                        />
                    </View>
                </View>
            </ScrollView>
        </ModalSheet>
    );
}

type DetailActionProps = {
    icon: ComponentProps<typeof Ionicons>["name"];
    label: string;
    a11yLabel?: string;
    destructive?: boolean;
    disabled?: boolean;
    onPress: () => void;
};

function DetailAction({
    icon,
    label,
    a11yLabel,
    destructive = false,
    disabled = false,
    onPress,
}: Readonly<DetailActionProps>) {
    return (
        <TouchableOpacity
            style={styles.actionButton}
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={a11yLabel ?? label}
            accessibilityState={{ disabled }}
        >
            <Ionicons
                name={icon}
                size={14}
                color={destructive ? Colors.textOrange : Colors.ink}
            />
            <Text
                style={[
                    styles.actionButtonText,
                    destructive && styles.deleteText,
                ]}
            >
                {label}
            </Text>
        </TouchableOpacity>
    );
}
