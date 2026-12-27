import { StyleSheet, View } from "react-native";
import { Colors, Spacing } from "../../constants/theme";
import { StatTile } from "../ui/StatTile";

interface Props {
    completedBingoCount: number;
    bingoCount: number;
    bookCount: number;
    badgeCount: number;
}

export function ProfileStats({
    completedBingoCount,
    bingoCount,
    bookCount,
    badgeCount,
}: Readonly<Props>) {
    return (
        <View style={styles.row}>
            <StatTile
                color={Colors.blockPowder}
                value={
                    completedBingoCount > 0 ? completedBingoCount : bingoCount
                }
                label={
                    completedBingoCount > 0
                        ? completedBingoCount < 2
                            ? "Bingo\ncompleté"
                            : "Bingos\ncompletés"
                        : bingoCount < 2
                          ? "Bingo\nen cours"
                          : "Bingos\nen cours"
                }
            />
            <StatTile
                color={Colors.blockSalmon}
                value={bookCount}
                label={bookCount < 2 ? "Livre\ndévoré" : "Livres\ndévorés"}
            />
            <StatTile
                color={Colors.blockCoral}
                value={badgeCount}
                label={badgeCount < 2 ? "Badge\ngagné" : "Badges\ngagnés"}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        gap: Spacing.sm,
        marginBottom: Spacing.md,
    },
});
