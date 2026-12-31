import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Colors, Spacing } from "../../../constants/theme";

type Props = {
    /** Custom grids only. */
    onEdit?: () => void;
    /** Ongoing custom grids only. */
    onArchive?: () => void;
    onRemove: () => void;
};

const HIT_SLOP = { top: 12, bottom: 12, left: 4, right: 4 };

export function GridHeaderActions({
    onEdit,
    onArchive,
    onRemove,
}: Readonly<Props>) {
    return (
        <View style={styles.row}>
            {onEdit && (
                <TouchableOpacity
                    onPress={onEdit}
                    accessibilityRole="button"
                    accessibilityLabel="Modifier cette grille"
                    hitSlop={HIT_SLOP}
                    style={styles.button}
                >
                    <Ionicons
                        name="create-outline"
                        size={20}
                        color={Colors.ink}
                    />
                </TouchableOpacity>
            )}
            {onArchive && (
                <TouchableOpacity
                    onPress={onArchive}
                    accessibilityRole="button"
                    accessibilityLabel="Archiver cette grille"
                    hitSlop={HIT_SLOP}
                    style={styles.button}
                >
                    <Ionicons
                        name="archive-outline"
                        size={20}
                        color={Colors.ink}
                    />
                </TouchableOpacity>
            )}
            <TouchableOpacity
                onPress={onRemove}
                accessibilityRole="button"
                accessibilityLabel="Retirer cette grille"
                hitSlop={HIT_SLOP}
                style={[styles.button, styles.remove]}
            >
                <Ionicons name="trash-outline" size={20} color={Colors.ink} />
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", gap: Spacing.micro },
    button: { paddingHorizontal: Spacing.xxs },
    remove: { opacity: 0.6 },
});
