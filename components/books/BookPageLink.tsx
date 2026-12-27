import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity } from "react-native";
import { Text } from "../ui/Text";
import { Colors, Spacing } from "../../constants/theme";
import { useOpenBookPage } from "../../hooks/books/useOpenBookPage";
import { formStyles } from "../ui/formStyles";

type Props = {
    bookId: string | null | undefined;
    /** Closes the modal hosting the link before leaving the screen. */
    onNavigate: () => void;
};

export function BookPageLink({ bookId, onNavigate }: Readonly<Props>) {
    const openBookPage = useOpenBookPage();
    if (!bookId) return null;

    return (
        <TouchableOpacity
            style={styles.link}
            onPress={() => {
                onNavigate();
                openBookPage(bookId);
            }}
            accessibilityRole="link"
            accessibilityLabel="Voir la fiche du livre"
        >
            <Text style={[formStyles.linkText, styles.text]}>
                Voir la fiche du livre
            </Text>
            <Ionicons name="arrow-forward" size={14} color={Colors.ink} />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    link: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.xxs,
        paddingBottom: Spacing.xxs,
    },
    text: { color: Colors.ink },
});
