import { View } from "react-native";
import { Colors, Spacing } from "../../constants/theme";
import { StatTile, StatTileRow } from "../ui/StatTile";

type Props = {
    bookCount: number;
    averagePages: number | undefined;
    gridBookCount: number;
    completedBingoCount: number;
    averageRating: number | undefined;
    earnedBadgeCount: number;
};

export function StatsOverview({
    bookCount,
    averagePages,
    gridBookCount,
    completedBingoCount,
    averageRating,
    earnedBadgeCount,
}: Readonly<Props>) {
    return (
        <View style={{ marginBottom: Spacing.xs }}>
            <StatTileRow>
                <StatTile
                    color={Colors.blockPowder}
                    value={bookCount}
                    label={bookCount < 2 ? "Livre\nlu" : "Livres\nlus"}
                />
                <StatTile
                    color={Colors.blockLavender}
                    value={averagePages?.toLocaleString("fr-FR") ?? "–"}
                    label={"Pages\npar livre"}
                />
                <StatTile
                    color={Colors.blockPeach}
                    value={gridBookCount}
                    label={
                        gridBookCount < 2
                            ? "Livre dans\nune grille"
                            : "Livres dans\nune grille"
                    }
                />
            </StatTileRow>
            <StatTileRow>
                <StatTile
                    color={Colors.blockSalmon}
                    value={completedBingoCount}
                    label={
                        completedBingoCount < 2
                            ? "Bingo\ncomplété"
                            : "Bingos\ncomplétés"
                    }
                />
                <StatTile
                    color={Colors.blockSky}
                    value={
                        averageRating === undefined
                            ? "–"
                            : averageRating.toFixed(1)
                    }
                    label={"Note\nmoyenne"}
                />
                <StatTile
                    color={Colors.blockPeriwinkle}
                    value={earnedBadgeCount}
                    label={
                        earnedBadgeCount < 2 ? "Badge\ngagné" : "Badges\ngagnés"
                    }
                />
            </StatTileRow>
        </View>
    );
}
