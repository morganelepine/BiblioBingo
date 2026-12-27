import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Platform, StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import { useEnableNotifications } from "../../hooks/profile/useEnableNotifications";
import { useAuth } from "../../hooks/useAuth";

export function NotificationOnboardingCta() {
    const { session } = useAuth();
    const enableNotifications = useEnableNotifications();
    const [granted, setGranted] = useState(false);

    if (Platform.OS === "ios") return null;

    async function handlePress() {
        const ok = await enableNotifications.enable();
        if (ok) setGranted(true);
    }

    if (granted) {
        const doneLabel = session
            ? "Rappels activés"
            : "Rappels activés dès la création de ton compte";

        return (
            <View style={styles.done} accessibilityLabel={doneLabel}>
                <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color={Colors.ink}
                />
                <Text style={styles.doneText}>{doneLabel}</Text>
            </View>
        );
    }

    return (
        <TouchableOpacity
            style={styles.button}
            onPress={handlePress}
            disabled={enableNotifications.isPending}
            accessibilityRole="button"
            accessibilityLabel="Activer les rappels pour ne pas oublier de compléter ma grille"
        >
            <Text style={styles.buttonText}>Activer les notifications</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    button: {
        borderRadius: BorderRadius.pill,
        borderWidth: 1,
        borderColor: Colors.ink,
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.sm,
        backgroundColor: `${Colors.canvas}88`,
    },
    buttonText: {
        fontSize: FontSize.button,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
    },
    done: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.xs,
    },
    doneText: {
        fontSize: FontSize.button,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
    },
});
