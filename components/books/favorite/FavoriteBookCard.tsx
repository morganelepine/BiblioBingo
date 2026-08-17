import { StyleSheet, Text, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { FavoriteBook } from "../../../types";

type Props = {
    item: FavoriteBook;
};

export function FavoriteBookCard({ item }: Readonly<Props>) {
    return (
        <View
            style={styles.card}
            accessibilityLabel={`${item.book_title}, ${item.book_author}`}
        >
            <Text style={styles.title} numberOfLines={2}>
                {item.book_title}
            </Text>
            <Text style={styles.author} numberOfLines={1}>
                {item.book_author}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: BorderRadius.md,
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        marginBottom: Spacing.sm,
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        backgroundColor: `${Colors.blockBlue}66`,
    },
    title: {
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.medium,
        marginRight: Spacing.sm,
    },
    author: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkSubtle,
    },
});
