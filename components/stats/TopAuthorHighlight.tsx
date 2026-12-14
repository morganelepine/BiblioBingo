import { StyleSheet, Text, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import { plural } from "../../lib/plural";

type Props = {
    author: string;
    count: number;
};

/** Only rendered once an author has been read at least twice, see `findTopAuthors`. */
export function TopAuthorHighlight({ author, count }: Readonly<Props>) {
    return (
        <View
            style={styles.card}
            accessible
            accessibilityLabel={`Auteur·ice le·la plus lu·e : ${author}, ${plural(count, "livre")}`}
        >
            <Text style={styles.eyebrow}>Auteur·ice le·la plus lu·e</Text>
            <Text style={styles.author}>{author}</Text>
            <Text style={styles.count}>{plural(count, "livre")} lus</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.blockBlue,
        borderRadius: BorderRadius.md,
        padding: Spacing.md,
        alignItems: "center",
    },
    eyebrow: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkSecondary,
        textTransform: "uppercase",
        letterSpacing: 0.4,
        marginBottom: Spacing.xxs,
    },
    author: {
        fontSize: FontSize.body,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
        textAlign: "center",
    },
    count: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkSecondary,
        marginTop: Spacing.xxs,
    },
});
