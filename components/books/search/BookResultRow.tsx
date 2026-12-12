import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import type { CatalogueEntry } from "../../../types";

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
            {book.cover_url ? (
                <Image
                    source={{ uri: book.cover_url }}
                    style={styles.thumbnail}
                    accessible={false}
                />
            ) : (
                <View style={styles.thumbnail} />
            )}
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

const THUMB_W = 50;
const THUMB_H = 72;

const styles = StyleSheet.create({
    resultRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
        paddingVertical: Spacing.sm,
        borderBottomWidth: 1,
        borderBottomColor: Colors.hairlineSoft,
    },
    thumbnail: {
        width: THUMB_W,
        height: THUMB_H,
        borderRadius: 3,
        backgroundColor: Colors.hairline,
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
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkSubtle,
    },
});
