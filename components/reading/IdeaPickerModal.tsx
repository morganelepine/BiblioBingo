import { ScrollView, StyleSheet } from "react-native";
import { Text } from "../ui/Text";
import { Spacing } from "../../constants/theme";
import { useReadingStatusActions } from "../../hooks/books/useReadingStatusActions";
import type { UserBook } from "../../types";
import { BookCard } from "../books/BookCard";
import { formStyles } from "../ui/formStyles";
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
                <Text style={formStyles.sheetTitle} accessibilityRole="header">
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
});
