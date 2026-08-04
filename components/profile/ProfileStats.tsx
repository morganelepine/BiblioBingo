import { StyleSheet, Text, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";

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
            <View style={[styles.stat, { backgroundColor: Colors.blockBlue }]}>
                <Text style={styles.number}>
                    {completedBingoCount > 0 ? completedBingoCount : bingoCount}
                </Text>
                {completedBingoCount > 0 ? (
                    <Text style={styles.label}>
                        {completedBingoCount < 2
                            ? "Bingo completé"
                            : "Bingos completés"}
                    </Text>
                ) : (
                    <Text style={styles.label}>
                        {bingoCount < 2 ? "Bingo en cours" : "Bingos en cours"}
                    </Text>
                )}
            </View>
            <View style={[styles.stat, { backgroundColor: Colors.blockMauve }]}>
                <Text style={styles.number}>{bookCount}</Text>
                <Text style={styles.label}>
                    {bookCount < 2 ? "Livre dévoré" : "Livres dévorés"}
                </Text>
            </View>
            <View
                style={[styles.stat, { backgroundColor: Colors.blockOrange }]}
            >
                <Text style={styles.number}>{badgeCount}</Text>
                <Text style={styles.label}>
                    {badgeCount < 2 ? "Badge gagné" : "Badges gagnés"}
                </Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        gap: Spacing.sm,
        marginBottom: Spacing.md,
    },
    stat: {
        flex: 1,
        borderRadius: BorderRadius.md,
        padding: Spacing.sm,
        alignItems: "center",
    },
    number: {
        fontSize: FontSize.headline,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
    label: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkSecondary,
        marginTop: 2,
        textTransform: "uppercase",
        textAlign: "center",
        letterSpacing: 0.4,
    },
});
