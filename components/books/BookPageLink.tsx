import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StyleSheet, Text, TouchableOpacity } from "react-native";
import { Colors, FontFamily, FontSize, Spacing } from "../../constants/theme";

type Props = {
    bookId: string | null | undefined;
    /** Closes the modal hosting the link before leaving the screen. */
    onNavigate: () => void;
};

export function BookPageLink({ bookId, onNavigate }: Readonly<Props>) {
    const router = useRouter();
    if (!bookId) return null;

    return (
        <TouchableOpacity
            style={styles.link}
            onPress={() => {
                onNavigate();
                router.push(`/book/${bookId}`);
            }}
            accessibilityRole="link"
            accessibilityLabel="Voir la fiche du livre"
        >
            <Text style={styles.text}>Voir la fiche du livre</Text>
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
    text: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.ink,
        textTransform: "uppercase",
        letterSpacing: 0.3,
    },
});
