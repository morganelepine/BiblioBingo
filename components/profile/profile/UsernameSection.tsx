import { useState } from "react";
import { View } from "react-native";
import { Text } from "../../ui/Text";
import { TextInput } from "../../ui/TextInput";
import { Colors } from "../../../constants/theme";
import { useUpdateUsername } from "../../../hooks/profile/useProfile";
import { ApiError } from "../../../lib/api";
import { AppAlert } from "../../../lib/appAlert";
import { FormActionButtons } from "../sections/FormActionButtons";
import { formStyles } from "../../ui/formStyles";
import { SectionCard, sectionRowStyle } from "../sections/SectionCard";
import { TextActionLink } from "../../ui/TextActionLink";

// Same limit as the API (PATCH /me).
const USERNAME_MAX_LENGTH = 40;

interface Props {
    username?: string;
}

export function UsernameSection({ username }: Readonly<Props>) {
    const updateUsername = useUpdateUsername();
    const [editing, setEditing] = useState(false);
    const [input, setInput] = useState("");

    function startEditing() {
        setInput(username ?? "");
        setEditing(true);
    }

    async function save() {
        const trimmed = input.trim();
        if (!trimmed) {
            AppAlert.alert(
                "Erreur",
                "Le nom d'utilisateur·ice ne peut pas être vide",
            );
            return;
        }
        try {
            await updateUsername.mutateAsync(trimmed);
            setEditing(false);
        } catch (e) {
            if (e instanceof ApiError && e.status === 409) {
                AppAlert.alert(
                    "Nom indisponible",
                    "Ce nom d'utilisateur·ice est déjà utilisé",
                );
            } else {
                AppAlert.alert(
                    "Erreur",
                    "Impossible de sauvegarder le nom d'utilisateur·ice",
                );
            }
        }
    }

    return (
        <SectionCard
            label="Mon pseudo"
            accessibilityLabel="Nom d'utilisateur ou d'utilisatrice"
        >
            {editing ? (
                <>
                    <TextInput
                        style={formStyles.underlineInput}
                        value={input}
                        onChangeText={setInput}
                        placeholder="Ton nom d'utilisateur·ice"
                        placeholderTextColor={Colors.ink + "4D"}
                        autoFocus
                        autoCorrect={false}
                        maxLength={USERNAME_MAX_LENGTH}
                        returnKeyType="done"
                        onSubmitEditing={save}
                        accessibilityLabel="Saisir un nom d'utilisateur·ice"
                    />
                    <FormActionButtons
                        onCancel={() => setEditing(false)}
                        onSave={save}
                        saving={updateUsername.isPending}
                        saveAccessibilityLabel="Sauvegarder le nom d'utilisateur·ice"
                    />
                </>
            ) : (
                <View style={sectionRowStyle.row}>
                    <Text
                        style={sectionRowStyle.value}
                        accessibilityLabel={
                            username
                                ? `@${username}`
                                : "Aucun nom d'utilisateur·ice"
                        }
                    >
                        {username ? `@${username}` : "—"}
                    </Text>
                    <TextActionLink
                        label={username ? "Modifier" : "Ajouter"}
                        onPress={startEditing}
                        accessibilityLabel={
                            username
                                ? "Modifier le nom d'utilisateur·ice"
                                : "Ajouter un nom d'utilisateur·ice"
                        }
                    />
                </View>
            )}
        </SectionCard>
    );
}
