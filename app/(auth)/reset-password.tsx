import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PasswordInput } from "../../components/ui/PasswordInput";
import { formStyles } from "../../components/ui/formStyles";
import { Colors, FontSize, Spacing } from "../../constants/theme";
import { translateAuthError, updatePassword } from "../../lib/auth";
import { supabase } from "../../lib/supabase";

export default function ResetPasswordScreen() {
    const { code } = useLocalSearchParams<{ code?: string }>();
    const router = useRouter();

    const [ready, setReady] = useState(false);
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const confirmRef = useRef<TextInput>(null);

    useEffect(() => {
        if (!code) {
            setError("Lien invalide ou expiré.");
            return;
        }
        supabase.auth.exchangeCodeForSession(code).then(({ error: e }) => {
            if (e) setError(translateAuthError(e));
            else setReady(true);
        });
    }, []);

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
            await updatePassword(password);
            router.replace("/(tabs)");
        } catch (e) {
            setError(translateAuthError(e));
        } finally {
            setLoading(false);
        }
    }

    return (
        <SafeAreaView style={styles.flex} edges={["bottom"]}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === "ios" ? "padding" : "height"}
            >
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={styles.container}>
                        {!ready && !error ? (
                            <ActivityIndicator color={Colors.ink} />
                        ) : error && !ready ? (
                            <>
                                <Text
                                    style={formStyles.formError}
                                    accessibilityRole="alert"
                                    accessibilityLiveRegion="assertive"
                                >
                                    {error}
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
                        ) : (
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
                        )}
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1, backgroundColor: Colors.canvas },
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
