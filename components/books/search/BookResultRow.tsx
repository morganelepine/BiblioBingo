import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../../ui/Text";
import {
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import type { CatalogueEntry } from "../../../types";
import { CoverThumb } from "../../ui/CoverThumb";

export function BookResultRow({
    book,
    onPress,
}: Readonly<{ book: CatalogueEntry; onPress: () => void }>) {
    const details = [book.authors[0], book.first_published_year].filter(
        Boolean,
    );
    return (
        <TouchableOpacity
            style={styles.resultRow}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={[book.title, ...details].join(", ")}
        >
            <CoverThumb uri={book.cover_url} />
            <View style={styles.resultText}>
                <Text style={styles.resultTitle} numberOfLines={2}>
                    {book.title}
                </Text>
                {details.length > 0 && (
                    <Text style={styles.resultAuthor} numberOfLines={1}>
                        {details.join(" · ")}
                    </Text>
                )}
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    resultRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
        paddingVertical: Spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: Colors.hairlineSoft,
    },
    resultText: {
        flex: 1,
        gap: 2,
    },
    resultTitle: {
        fontSize: FontSize.body,
        fontWeight: FontWeight.medium,
        color: Colors.ink,
    },
    resultAuthor: {
        fontSize: FontSize.caption,
        color: Colors.inkSubtle,
    },
});
