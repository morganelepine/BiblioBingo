import { StyleSheet, View } from "react-native";
import { Text } from "../ui/Text";
import {
    BorderRadius,
    Colors,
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
        backgroundColor: Colors.blockPowder,
        borderRadius: BorderRadius.sm,
        padding: Spacing.md,
        marginBottom: Spacing.md,
        alignItems: "center",
    },
    eyebrow: {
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
        fontSize: FontSize.caption,
        color: Colors.inkSecondary,
        marginTop: Spacing.xxs,
    },
});
