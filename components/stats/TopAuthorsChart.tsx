import { StyleSheet, Text, View } from "react-native";
import { TrackBar } from "./TrackBar";
import { StatsSectionCard } from "./StatsSectionCard";
import {
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import { AuthorCount } from "../../lib/stats";

type Props = {
    authors: AuthorCount[];
};

export function TopAuthorsChart({ authors }: Readonly<Props>) {
    if (authors.length === 0) {
        return null;
    }

    const max = Math.max(...authors.map((a) => a.count), 1);

    return (
        <StatsSectionCard label="Auteur·ice·s les plus lu·e·s">
            {authors.map(({ author, count }) => (
                <View
                    key={author}
                    style={styles.row}
                    accessible
                    accessibilityLabel={`${author} : ${count} livres lus`}
                >
                    <Text style={styles.label} numberOfLines={2}>
                        {author}
                    </Text>
                    <TrackBar
                        count={count}
                        max={max}
                        color={Colors.blockBlue}
                    />
                    <Text style={styles.count}>{count}</Text>
                </View>
            ))}
        </StatsSectionCard>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.xs,
    },
    label: {
        width: 92,
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.ink,
    },
    count: {
        width: 24,
        textAlign: "right",
        fontSize: FontSize.caption,
        fontWeight: FontWeight.bold,
        color: Colors.inkSecondary,
    },
});
