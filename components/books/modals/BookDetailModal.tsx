import {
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
import { BookEntry } from "../../../types";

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
    book: BookEntry | null;
    onClose: () => void;
    onEdit: () => void;
};

export function BookDetailModal({ book, onClose, onEdit }: Readonly<Props>) {
    return (
        <ModalSheet visible={book !== null} onClose={onClose}>
            <ScrollView>
                <View style={styles.hero}>
                    <Text style={styles.heroTitle}>{book?.book_title}</Text>
                    <Hearts rating={book?.book_rating} size="lg" />
                </View>

                <View style={styles.body}>
                    {book?.book_author ? (
                        <DetailRow
                            label="Auteur·ice"
                            value={book.book_author}
                        />
                    ) : null}
                    {book?.read_at ? (
                        <DetailRow
                            label="Lu le"
                            value={new Date(book.read_at).toLocaleDateString(
                                "fr-FR",
                                {
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric",
                                },
                            )}
                        />
                    ) : null}

                    <DetailRow
                        label="Validé dans la grille"
                        value={book?.user_bingo_title ?? "—"}
                    />
                    {book?.theme_label ? (
                        <DetailRow label="Thème" value={book.theme_label} />
                    ) : null}

                    <View style={styles.separator} />
                    <TouchableOpacity
                        style={styles.editButton}
                        onPress={onEdit}
                        accessibilityRole="button"
                        accessibilityLabel="Modifier la lecture"
                    >
                        <Ionicons
                            name="refresh-outline"
                            size={14}
                            color={Colors.ink}
                        />
                        <Text style={styles.editButtonText}>Modifier</Text>
                    </TouchableOpacity>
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
    editButton: {
        flexDirection: "row",
        alignSelf: "center",
        alignItems: "center",
        gap: Spacing.xxs,
        opacity: 0.6,
    },
    editButtonText: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.ink,
        textTransform: "uppercase",
        letterSpacing: 0.5,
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
