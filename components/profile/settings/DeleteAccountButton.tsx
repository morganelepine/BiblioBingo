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
import { useDeleteAccount } from "../../../hooks/profile/useProfile";
import { AppAlert } from "../../../lib/appAlert";

export function DeleteAccountButton() {
    const { signOut } = useAuth();
    const { mutateAsync: deleteAccount } = useDeleteAccount();
    const [loading, setLoading] = useState(false);

    function handleDeleteAccount() {
        AppAlert.alert(
            "Supprimer mon compte",
            "Cette action est définitive : ton compte et toutes tes données (bingos, livres, badges, cartes) seront supprimés. Veux-tu continuer ?",
            [
                {
                    text: "Supprimer mon compte",
                    style: "default",
                    onPress: async () => {
                        setLoading(true);
                        try {
                            await deleteAccount();
                            await signOut();
                        } catch {
                            AppAlert.alert(
                                "Erreur",
                                "Impossible de supprimer le compte. Réessaie plus tard.",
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
            onPress={handleDeleteAccount}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel="Supprimer mon compte"
            accessibilityState={{ disabled: loading }}
        >
            {loading ? (
                <ActivityIndicator color={Colors.semanticError} />
            ) : (
                <Text style={styles.text}>Supprimer mon compte</Text>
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
        marginTop: Spacing.sm,
        backgroundColor: "rgba(255, 59, 48, 0.1)",
    },
    text: {
        fontSize: FontSize.bodyXs,
        fontWeight: FontWeight.semibold,
        color: Colors.semanticError,
        textAlign: "center",
    },
});
