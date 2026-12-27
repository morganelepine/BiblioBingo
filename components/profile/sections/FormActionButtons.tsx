import {
    ActivityIndicator,
    StyleSheet,
    TouchableOpacity,
    View,
} from "react-native";
import { Text } from "../../ui/Text";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";

interface Props {
    onCancel: () => void;
    onSave: () => void;
    saving: boolean;
    saveAccessibilityLabel: string;
    cancelAccessibilityLabel?: string;
}

export function FormActionButtons({
    onCancel,
    onSave,
    saving,
    saveAccessibilityLabel,
    cancelAccessibilityLabel = "Annuler la modification",
}: Readonly<Props>) {
    return (
        <View style={styles.actions}>
            <TouchableOpacity
                onPress={onCancel}
                style={styles.cancelButton}
                accessibilityRole="button"
                accessibilityLabel={cancelAccessibilityLabel}
            >
                <Text style={styles.cancelButtonText}>Annuler</Text>
            </TouchableOpacity>
            <TouchableOpacity
                onPress={onSave}
                style={styles.saveButton}
                disabled={saving}
                accessibilityRole="button"
                accessibilityLabel={saveAccessibilityLabel}
                accessibilityState={{ disabled: saving }}
            >
                {saving ? (
                    <ActivityIndicator color={Colors.onPrimary} size="small" />
                ) : (
                    <Text style={styles.saveButtonText}>Sauvegarder</Text>
                )}
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    actions: {
        flexDirection: "row",
        gap: Spacing.xs,
        justifyContent: "flex-end",
    },
    cancelButton: {
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.xxs,
        paddingHorizontal: Spacing.md,
    },
    cancelButtonText: {
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.medium,
        color: Colors.inkSecondary,
    },
    saveButton: {
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.xxs,
        paddingHorizontal: Spacing.md,
        minWidth: 100,
        alignItems: "center",
    },
    saveButtonText: {
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.semibold,
        color: Colors.onPrimary,
    },
});
