import { ScrollView, StyleSheet, Text } from "react-native";
import { Colors, FontSize, FontWeight, Spacing } from "../../constants/theme";
import { useReadingStatusActions } from "../../hooks/books/useReadingStatusActions";
import type { UserBook } from "../../types";
import { BookCard } from "../books/BookCard";
import { ModalSheet } from "../ui/ModalSheet";

type Props = {
    visible: boolean;
    ideas: UserBook[];
    onClose: () => void;
};

/** Picks the book in progress among the reading ideas. */
export function IdeaPickerModal({ visible, ideas, onClose }: Readonly<Props>) {
    const readingStatus = useReadingStatusActions();

    return (
        <ModalSheet visible={visible} onClose={onClose}>
            <ScrollView contentContainerStyle={styles.content}>
                <Text style={styles.title} accessibilityRole="header">
                    Quelle idée commences-tu&nbsp;?
                </Text>
                {ideas.map((idea) => (
                    <BookCard
                        key={idea.id}
                        item={idea}
                        onPress={() => readingStatus.start(idea, onClose)}
                    />
                ))}
            </ScrollView>
        </ModalSheet>
    );
}

const styles = StyleSheet.create({
    content: { padding: Spacing.lg, gap: Spacing.xs },
    title: {
        fontSize: FontSize.bodyLg,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
        marginBottom: Spacing.xs,
    },
});
