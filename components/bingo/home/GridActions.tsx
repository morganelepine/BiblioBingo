import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Spacing, Colors } from "../../../constants/theme";
import { useAuth } from "../../../hooks/useAuth";
import { AuthPromptModal } from "../../ui/AuthPromptModal";
import { TapeButton } from "../../ui/TapeButton";
import { AddGridModal } from "../thematic/AddGridModal";

/** Adding a ready-made grid, or making one's own (signed in only). */
export function GridActions() {
    const router = useRouter();
    const { session } = useAuth();
    const [showAddGrid, setShowAddGrid] = useState(false);
    const [showAuthPrompt, setShowAuthPrompt] = useState(false);

    return (
        <View style={styles.row}>
            <TapeButton
                label="Créer"
                accessibilityLabel="Créer ma propre grille"
                icon="create-outline"
                color={Colors.blockPowder}
                onPress={() =>
                    session
                        ? router.push("/grid-editor")
                        : setShowAuthPrompt(true)
                }
                style={styles.button}
            />
            <TapeButton
                label="Ajouter"
                accessibilityLabel="Ajouter une grille"
                onPress={() => setShowAddGrid(true)}
                style={styles.button}
            />

            <AuthPromptModal
                visible={showAuthPrompt}
                onClose={() => setShowAuthPrompt(false)}
                message="Connecte-toi pour créer ta grille."
            />
            <AddGridModal
                visible={showAddGrid}
                onClose={() => setShowAddGrid(false)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", gap: Spacing.md, paddingBottom: Spacing.xs },
    button: { flex: 1, minWidth: 0 },
});
