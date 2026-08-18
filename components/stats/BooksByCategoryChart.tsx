import { StyleSheet, Text, View } from "react-native";
import { TrackBar } from "./TrackBar";
import { StatsSectionCard } from "./StatsSectionCard";
import {
    CategoryBlock,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import { CategoryCount } from "../../lib/stats";
import { ThemeCategory } from "../../types";

const CATEGORY_LABELS: Record<ThemeCategory, string> = {
    author: "Auteur·ice",
    title: "Titre",
    cover: "Couverture",
    genre: "Genre",
    theme: "Thème",
    reading: "Lecture",
};

type Props = {
    categories: CategoryCount[];
};

export function BooksByCategoryChart({ categories }: Readonly<Props>) {
    if (categories.length === 0) {
        return null;
    }

    const max = Math.max(...categories.map((c) => c.count), 1);

    return (
        <StatsSectionCard label="Livres lus par catégorie">
            {categories.map(({ category, count }) => (
                <View
                    key={category}
                    style={styles.row}
                    accessible
                    accessibilityLabel={`${CATEGORY_LABELS[category]} : ${count} ${
                        count < 2 ? "livre" : "livres"
                    }`}
                >
                    <Text style={styles.label} numberOfLines={1}>
                        {CATEGORY_LABELS[category]}
                    </Text>
                    <TrackBar
                        count={count}
                        max={max}
                        color={CategoryBlock[category]}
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
