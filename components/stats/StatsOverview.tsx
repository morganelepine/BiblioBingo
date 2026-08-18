import { StyleSheet, View } from "react-native";
import { Colors, Spacing } from "../../constants/theme";
import { StatTile } from "../ui/StatTile";

type Props = {
    totalBookCount: number;
    yearBookCount: number;
    gridBookCount: number;
    completedBingoCount: number;
    averageRating: number | undefined;
    earnedBadgeCount: number;
};

export function StatsOverview({
    totalBookCount,
    yearBookCount,
    gridBookCount,
    completedBingoCount,
    averageRating,
    earnedBadgeCount,
}: Readonly<Props>) {
    return (
        <View style={{ marginBottom: Spacing.xs }}>
            <View style={styles.row}>
                <StatTile
                    color={Colors.blockBlue}
                    value={totalBookCount}
                    label={
                        totalBookCount < 2
                            ? "Livre lu\nau total"
                            : "Livres lus\nau total"
                    }
                />
                <StatTile
                    color={Colors.blockPink}
                    value={yearBookCount}
                    label={
                        yearBookCount < 2
                            ? "Livre lu\ncette année"
                            : "Livres lus\ncette année"
                    }
                />
                <StatTile
                    color={Colors.blockYellow}
                    value={gridBookCount}
                    label={
                        gridBookCount < 2
                            ? "Livre dans\nune grille"
                            : "Livres dans\nune grille"
                    }
                />
            </View>
            <View style={styles.row}>
                <StatTile
                    color={Colors.blockOrange}
                    value={completedBingoCount}
                    label={
                        completedBingoCount < 2
                            ? "Bingo\ncomplété"
                            : "Bingos\ncomplétés"
                    }
                />
                <StatTile
                    color={Colors.blockGreen}
                    value={
                        averageRating === undefined
                            ? "–"
                            : averageRating.toFixed(1)
                    }
                    label={"Note\nmoyenne"}
                />
                <StatTile
                    color={Colors.blockMauve}
                    value={earnedBadgeCount}
                    label={
                        earnedBadgeCount < 2 ? "Badge\ngagné" : "Badges\ngagnés"
                    }
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        gap: Spacing.xs,
        marginBottom: Spacing.xs,
    },
});
