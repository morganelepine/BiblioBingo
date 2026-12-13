import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Colors, FontSize, FontWeight, Spacing } from "../../constants/theme";
import type { UserBook } from "../../types";
import { CoverThumb } from "../ui/CoverThumb";

type Props = {
    reading: UserBook;
    onPress: () => void;
};

/** The book in progress; opens its page, where it can be finished. */
export function CurrentReadingCard({ reading, onPress }: Readonly<Props>) {
    const author = reading.book_author ? `, de ${reading.book_author}` : "";
    return (
        <TouchableOpacity
            style={styles.book}
            onPress={onPress}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`En cours : ${reading.book_title}${author}`}
            accessibilityHint="Ouvre la fiche du livre"
        >
            <CoverThumb uri={reading.cover_url ?? null} />
            <View style={styles.bookText}>
                <Text style={styles.status}>En cours</Text>
                <Text style={styles.title} numberOfLines={2}>
                    {reading.book_title}
                </Text>
                {reading.book_author ? (
                    <Text style={styles.author} numberOfLines={1}>
                        {reading.book_author}
                    </Text>
                ) : null}
            </View>
            <Ionicons
                name="chevron-forward"
                size={20}
                color={Colors.ink}
                accessible={false}
            />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    book: { flexDirection: "row", gap: Spacing.sm, alignItems: "center" },
    bookText: { flex: 1, gap: Spacing.micro },
    status: { fontSize: FontSize.caption, color: Colors.inkSecondary },
    title: {
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
    },
    author: { fontSize: FontSize.bodyXs, color: Colors.inkSecondary },
});
