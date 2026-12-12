import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BookPageLink } from "../BookPageLink";
import { Hearts } from "../../ui/Hearts";
import { ModalSheet } from "../../ui/ModalSheet";
import { DetailRow } from "../../ui/DetailRow";
import { Colors } from "../../../constants/theme";
import { formatLongDate } from "../../../lib/date";
import { BookEntry } from "../../../types";
import { bookDetailStyles as styles } from "./bookDetailLayout";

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
                    <BookPageLink bookId={book?.book_id} onNavigate={onClose} />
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
                            value={formatLongDate(book.read_at)}
                        />
                    ) : null}

                    <DetailRow
                        label="Validé dans la grille"
                        value={book?.user_bingo_title ?? "—"}
                    />

                    {book?.theme_label ? (
                        <DetailRow label="Thème" value={book.theme_label} />
                    ) : null}

                    {book?.book_note ? (
                        <DetailRow
                            label="Ma note privée"
                            value={book.book_note}
                            quote
                        />
                    ) : null}

                    <View style={styles.separator} />
                    <View style={styles.actions}>
                        <TouchableOpacity
                            style={styles.actionButton}
                            onPress={onEdit}
                            accessibilityRole="button"
                            accessibilityLabel="Modifier la lecture"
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
                    </View>
                </View>
            </ScrollView>
        </ModalSheet>
    );
}
