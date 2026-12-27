import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity } from "react-native";
import { Text } from "../../ui/Text";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontFamily,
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
            <Ionicons name="add-outline" size={20} color={Colors.ink} />
            <Text style={styles.addButtonText}>Ajouter une grille</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    addButton: {
        backgroundColor: Colors.canvas,
        flexDirection: "row",
        gap: Spacing.xs,
        borderStyle: "dashed",
        borderWidth: 2,
        borderColor: Colors.inkFaint,
        borderRadius: BorderRadius.sm,
        padding: Spacing.md,
        alignItems: "center",
        justifyContent: "center",
    },
    addButtonText: {
        fontFamily: FontFamily.heading,
        fontSize: FontSize.button,
        color: Colors.ink,
    },
});
