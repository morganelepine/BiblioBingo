import { useLocalSearchParams, useRouter } from "expo-router";
import { useRef, useState } from "react";
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from "react-native";
import { PasswordInput } from "../../components/ui/PasswordInput";
import { formStyles } from "../../components/ui/formStyles";
import { Text } from "../../components/ui/Text";
import { TextInput } from "../../components/ui/TextInput";
import { Screen } from "../../components/ui/Screen";
import { Colors, FontSize, Spacing } from "../../constants/theme";
import { resetPassword, translateAuthError } from "../../lib/auth";
import { clearCredentials } from "../../lib/credentials";

const INVALID_LINK = "Ce lien n'est plus valide. Demandes-en un nouveau.";

export default function ResetPasswordScreen() {
    // The API checked the e-mailed link and redirected here with
    // ?token=… if it's valid, ?error=INVALID_TOKEN otherwise.
    const { token } = useLocalSearchParams<{ token?: string }>();
    const router = useRouter();

    const ready = Boolean(token);
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const confirmRef = useRef<TextInput>(null);

    async function handleUpdate() {
        if (password.length < 10) {
            setError("Le mot de passe doit contenir au moins 10 caractères.");
            return;
        }
        if (password !== confirm) {
            setError("Les mots de passe ne correspondent pas.");
            return;
        }
        setLoading(true);
        setError(null);
        try {
            await resetPassword(token!, password);
            // A remembered password is now the old one.
            await clearCredentials();
            // Resetting revokes every session: sign in with the new password.
            router.replace({
                pathname: "/(auth)/login",
                params: { passwordReset: "1" },
            });
        } catch (e) {
            setError(translateAuthError(e));
        } finally {
            setLoading(false);
        }
    }

    return (
        <Screen edges={["bottom"]}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === "ios" ? "padding" : "height"}
            >
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={styles.container}>
                        {ready ? null : (
                            <>
                                <Text
                                    style={formStyles.formError}
                                    accessibilityRole="alert"
                                    accessibilityLiveRegion="assertive"
                                >
                                    {INVALID_LINK}
                                </Text>
                                <TouchableOpacity
                                    style={formStyles.button}
                                    onPress={() =>
                                        router.replace(
                                            "/(auth)/forgot-password",
                                        )
                                    }
                                    accessibilityRole="button"
                                    accessibilityLabel="Renvoyer un lien"
                                >
                                    <Text style={formStyles.buttonText}>
                                        Renvoyer un lien
                                    </Text>
                                </TouchableOpacity>
                            </>
                        )}
                        {ready ? (
                            <>
                                <Text style={styles.description}>
                                    Choisis un nouveau mot de passe d'au moins
                                    10 caractères.
                                </Text>
                                {error ? (
                                    <Text
                                        style={formStyles.formError}
                                        accessibilityRole="alert"
                                        accessibilityLiveRegion="assertive"
                                    >
                                        {error}
                                    </Text>
                                ) : null}
                                <PasswordInput
                                    value={password}
                                    onChangeText={setPassword}
                                    placeholder="Nouveau mot de passe"
                                    accessibilityLabel="Nouveau mot de passe"
                                    autoComplete="new-password"
                                    textContentType="newPassword"
                                    returnKeyType="next"
                                    onSubmitEditing={() =>
                                        confirmRef.current?.focus()
                                    }
                                />
                                <PasswordInput
                                    ref={confirmRef}
                                    value={confirm}
                                    onChangeText={setConfirm}
                                    placeholder="Confirmer le mot de passe"
                                    accessibilityLabel="Confirmer le mot de passe"
                                    autoComplete="new-password"
                                    textContentType="newPassword"
                                    returnKeyType="done"
                                    onSubmitEditing={handleUpdate}
                                />
                                <TouchableOpacity
                                    style={formStyles.button}
                                    onPress={handleUpdate}
                                    disabled={loading}
                                    accessibilityRole="button"
                                    accessibilityLabel="Enregistrer le nouveau mot de passe"
                                    accessibilityState={{ disabled: loading }}
                                >
                                    {loading ? (
                                        <ActivityIndicator
                                            color={Colors.onPrimary}
                                        />
                                    ) : (
                                        <Text style={formStyles.buttonText}>
                                            Enregistrer
                                        </Text>
                                    )}
                                </TouchableOpacity>
                            </>
                        ) : null}
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </Screen>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1 },
    scroll: { flexGrow: 1 },
    container: {
        flex: 1,
        paddingHorizontal: Spacing.xl,
        paddingTop: Spacing.lg,
        paddingBottom: Spacing.xxl,
        gap: Spacing.md,
    },
    description: {
        fontSize: FontSize.bodySm,
        color: Colors.inkSubtle,
        lineHeight: 22,
    },
});
