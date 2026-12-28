import { ActivityIndicator, ScrollView, View } from "react-native";
import { Colors } from "../../../constants/theme";
import { UserBook } from "../../../types";
import { templateListStyles as styles } from "../../bingo/thematic/templateListStyles";
import { BookCard } from "../../books/BookCard";
import { ModalSheet } from "../../ui/ModalSheet";
import { Text } from "../../ui/Text";

type Props = {
    visible: boolean;
    onClose: () => void;
    onBack?: () => void;
    isLoading?: boolean;
    books: UserBook[];
    onSelectBook: (book: UserBook) => void;
};

/** The read books a "flashback" card can place, to pick one. */
export function FlashbackBookSheet({
    visible,
    onClose,
    onBack,
    isLoading = false,
    books,
    onSelectBook,
}: Readonly<Props>) {
    return (
        <ModalSheet visible={visible} onClose={onClose} onBack={onBack}>
            <View style={styles.header}>
                <Text style={styles.subheading} accessibilityRole="header">
                    {
                        "Quel livre lu hors des dates d'une grille souhaites-tu placer ?"
                    }
                </Text>
            </View>

            <Content
                isLoading={isLoading}
                books={books}
                onSelectBook={onSelectBook}
            />
        </ModalSheet>
    );
}

function Content({
    isLoading,
    books,
    onSelectBook,
}: Readonly<Pick<Props, "isLoading" | "books" | "onSelectBook">>) {
    if (isLoading) {
        return (
            <View style={styles.loader}>
                <ActivityIndicator color={Colors.primary} />
            </View>
        );
    }

    if (books.length === 0) {
        return (
            <Text style={styles.emptyHint}>
                Aucun livre lu hors des dates de tes grilles en cours.
            </Text>
        );
    }

    return (
        <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
        >
            {books.map((book) => (
                <BookCard
                    key={book.id}
                    item={book}
                    onPress={() => onSelectBook(book)}
                />
            ))}
        </ScrollView>
    );
}
