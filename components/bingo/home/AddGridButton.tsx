import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity } from "react-native";
import { Text } from "../../ui/Text";
import {
    BorderRadius,
    Colors,
    FontSize,
    Spacing,
} from "../../../constants/theme";

type Props = {
    onPress: () => void;
};

export function AddGridButton({ onPress }: Readonly<Props>) {
    return (
        <TouchableOpacity
            style={styles.addButton}
            onPress={onPress}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Ajouter une grille thématique"
        >
            <Ionicons name="add-outline" size={18} color={Colors.inkMuted} />
            <Text style={styles.addButtonText}>Ajouter une grille</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    addButton: {
        backgroundColor: Colors.canvas,
        display: "flex",
        flexDirection: "row",
        gap: Spacing.xs,
        borderStyle: "dashed",
        borderWidth: 2,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.lg,
        padding: Spacing.md,
        marginTop: Spacing.xs,
        alignItems: "center",
        justifyContent: "center",
    },
    addButtonText: {
        fontSize: FontSize.button,
        color: Colors.inkMuted,
        letterSpacing: 0.5,
        textTransform: "uppercase",
    },
});
