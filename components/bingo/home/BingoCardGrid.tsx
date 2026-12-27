import { StyleSheet, View } from "react-native";
import { Colors, Spacing } from "../../../constants/theme";
import { Bingo } from "../../../types";
import { BingoCard } from "./BingoCard";

type Props = {
    bingos: Bingo[];
    onPress: (bingo: Bingo) => void;
    /** id → color, from assignBlockColorsByOrder over all the user's grids. */
    accentByBingoId: Map<string, string>;
};

/** Grids as taped photos, two to a row. */
export function BingoCardGrid({
    bingos,
    onPress,
    accentByBingoId,
}: Readonly<Props>) {
    if (bingos.length === 0) return null;

    // The map follows the creation order.
    const creationOrder = [...accentByBingoId.keys()];
    const rows: Bingo[][] = [];
    for (let i = 0; i < bingos.length; i += 2) {
        rows.push(bingos.slice(i, i + 2));
    }

    return (
        <View style={styles.grid}>
            {rows.map((row) => (
                <View key={row[0].id} style={styles.row}>
                    {row.map((bingo, index) => (
                        <BingoCard
                            key={bingo.id}
                            bingo={bingo}
                            onPress={onPress}
                            accent={
                                accentByBingoId.get(bingo.id) ??
                                Colors.blockPeriwinkle
                            }
                            rank={Math.max(creationOrder.indexOf(bingo.id), 0)}
                            leansRight={index === 1}
                        />
                    ))}
                    {/* Keeps a lone card at half width (same padding as a card). */}
                    {row.length === 1 && <View style={styles.spacer} />}
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    // Room for the tape sticking out above the cards.
    grid: { gap: Spacing.lg, paddingTop: Spacing.xs },
    row: { flexDirection: "row", gap: Spacing.md },
    spacer: { flex: 1, padding: Spacing.xs },
});
