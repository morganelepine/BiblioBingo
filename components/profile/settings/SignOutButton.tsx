import { useState } from "react";
import { ActivityIndicator, StyleSheet, TouchableOpacity } from "react-native";
import { Text } from "../../ui/Text";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";
import { useAuth } from "../../../hooks/useAuth";
import { AppAlert } from "../../../lib/appAlert";

export function SignOutButton() {
    const { signOut } = useAuth();
    const [loading, setLoading] = useState(false);

    async function handleSignOut() {
        AppAlert.alert(
            "Déconnexion",
            "Es-tu sûr·e de vouloir te déconnecter ?",
            [
                {
                    text: "Me déconnecter",
                    onPress: async () => {
                        setLoading(true);
                        try {
                            await signOut();
                        } catch {
                            AppAlert.alert(
                                "Erreur",
                                "Impossible de se déconnecter.",
                            );
                        } finally {
                            setLoading(false);
                        }
                    },
                },
                { text: "Annuler", style: "cancel" },
            ],
        );
    }

    return (
        <TouchableOpacity
            style={styles.button}
            onPress={handleSignOut}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel="Me déconnecter"
            accessibilityState={{ disabled: loading }}
        >
            {loading ? (
                <ActivityIndicator color={Colors.semanticError} />
            ) : (
                <Text style={styles.text}>Me déconnecter</Text>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    button: {
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.xl,
        backgroundColor: "rgba(211, 211, 211, 0.2)",
    },
    text: {
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.semibold,
        textAlign: "center",
    },
});
