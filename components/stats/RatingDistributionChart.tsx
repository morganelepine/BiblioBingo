import { StyleSheet, Text, View } from "react-native";
import { TrackBar } from "./TrackBar";
import { StatsSectionCard } from "./StatsSectionCard";
import { Colors, FontSize, FontWeight, Spacing } from "../../constants/theme";
import { RatingCount } from "../../lib/stats";
import { Hearts } from "../ui/Hearts";

type Props = {
    ratings: RatingCount[];
};

export function RatingDistributionChart({ ratings }: Readonly<Props>) {
    if (ratings.length === 0) {
        return null;
    }

    const max = Math.max(...ratings.map((r) => r.count), 1);

    return (
        <StatsSectionCard label="Répartition par note">
            {ratings.map(({ rating, count }) => (
                <View
                    key={rating}
                    style={styles.row}
                    accessible
                    accessibilityLabel={`${rating} sur 5 : ${count} ${
                        count < 2 ? "livre" : "livres"
                    }`}
                >
                    <View style={styles.heartsLabel}>
                        <Hearts rating={rating} />
                    </View>
                    <TrackBar
                        count={count}
                        max={max}
                        color={Colors.blockGreen}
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
    heartsLabel: {
        width: 92,
    },
    count: {
        width: 24,
        textAlign: "right",
        fontSize: FontSize.caption,
        fontWeight: FontWeight.bold,
        color: Colors.inkSecondary,
    },
});
