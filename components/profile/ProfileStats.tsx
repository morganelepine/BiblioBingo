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
                color={Colors.blockBlue}
                value={completedBingoCount > 0 ? completedBingoCount : bingoCount}
                label={
                    completedBingoCount > 0
                        ? completedBingoCount < 2
                            ? "Bingo completé"
                            : "Bingos completés"
                        : bingoCount < 2
                          ? "Bingo en cours"
                          : "Bingos en cours"
                }
            />
            <StatTile
                color={Colors.blockPink}
                value={bookCount}
                label={bookCount < 2 ? "Livre dévoré" : "Livres dévorés"}
            />
            <StatTile
                color={Colors.blockOrange}
                value={badgeCount}
                label={badgeCount < 2 ? "Badge gagné" : "Badges gagnés"}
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
