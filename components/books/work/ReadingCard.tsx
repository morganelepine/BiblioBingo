import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Colors, Spacing } from "../../../constants/theme";
import { StatTile } from "../../ui/StatTile";
import { workTextStyles } from "./workTextStyles";

type ReadingTile = { label: string; value: string; color: string };

type Props = {
    /** Stacked on the left. */
    tiles?: ReadingTile[];
    /** A single line in place of the tiles. */
    text?: string;
    /** On the right, as tall as the stack. */
    side?: ReadingTile;
    onPress?: () => void;
    pressLabel?: string;
    onActions: () => void;
};

export function ReadingCard({
    tiles = [],
    text,
    side,
    onPress,
    pressLabel,
    onActions,
}: Readonly<Props>) {
    const content = text ? (
        <Text style={workTextStyles.body}>{text}</Text>
    ) : (
        <View style={styles.tiles}>
            <View style={styles.stack}>
                {tiles.map((tile) => (
                    <StatTile key={tile.label} {...tile} detail />
                ))}
            </View>
            {side ? <StatTile {...side} detail /> : null}
        </View>
    );

    return (
        <View style={styles.row}>
            {onPress ? (
                <TouchableOpacity
                    style={styles.press}
                    onPress={onPress}
                    accessibilityRole="link"
                    accessibilityLabel={pressLabel}
                >
                    {content}
                </TouchableOpacity>
            ) : (
                <View style={styles.press}>{content}</View>
            )}
            <TouchableOpacity
                onPress={onActions}
                hitSlop={Spacing.sm}
                accessibilityRole="button"
                accessibilityLabel="Actions pour cette lecture"
            >
                <Ionicons
                    name="ellipsis-vertical"
                    size={20}
                    color={Colors.inkSecondary}
                />
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: Spacing.xs },
    press: { flex: 1 },
    tiles: { flexDirection: "row", gap: Spacing.xs },
    stack: { flex: 1, gap: Spacing.xs },
});
