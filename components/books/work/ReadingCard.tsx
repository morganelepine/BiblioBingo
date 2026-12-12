import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { DetailRow } from "../../ui/DetailRow";
import { Hearts } from "../../ui/Hearts";
import { StatTile } from "../../ui/StatTile";

export type ReadingTile = { label: string; value: string; color: string };

type Props = {
    tiles: ReadingTile[];
    /** False for reading ideas, which can't be rated. */
    rateable: boolean;
    rating: number | null;
    note: string | null;
    onEdit?: () => void;
    onPress?: () => void;
    pressLabel?: string;
};

export function ReadingCard({
    tiles,
    rateable,
    rating,
    note,
    onEdit,
    onPress,
    pressLabel,
}: Readonly<Props>) {
    const row = (
        <View style={styles.tiles}>
            {tiles.map((tile) => (
                <StatTile key={tile.label} {...tile} detail />
            ))}
        </View>
    );

    return (
        <View style={styles.card}>
            <View style={styles.header}>
                {rateable ? (
                    <View
                        style={styles.rating}
                        accessible
                        accessibilityLabel={
                            rating
                                ? `Ma note : ${rating} sur 5`
                                : "Pas encore de note"
                        }
                    >
                        <Hearts rating={rating ?? 0} size="lg" showEmpty />
                        {rating ? (
                            <Text style={styles.ratingText}>
                                {rating.toLocaleString("fr-FR")}/5
                            </Text>
                        ) : null}
                    </View>
                ) : (
                    <View />
                )}
                {onEdit ? (
                    <TouchableOpacity
                        onPress={onEdit}
                        hitSlop={Spacing.sm}
                        accessibilityRole="button"
                        accessibilityLabel="Modifier cette lecture"
                    >
                        <Ionicons
                            name="create-outline"
                            size={20}
                            color={Colors.inkSecondary}
                        />
                    </TouchableOpacity>
                ) : null}
            </View>
            {onPress ? (
                <TouchableOpacity
                    onPress={onPress}
                    accessibilityRole="link"
                    accessibilityLabel={pressLabel}
                >
                    {row}
                </TouchableOpacity>
            ) : (
                row
            )}
            {note ? (
                <DetailRow label="Mon avis privé" value={note} quote />
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    card: { gap: Spacing.xs },
    header: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: Spacing.xs,
    },
    rating: { flexDirection: "row", alignItems: "center", gap: Spacing.xs },
    ratingText: {
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
    tiles: { flexDirection: "row", gap: Spacing.xs },
});
