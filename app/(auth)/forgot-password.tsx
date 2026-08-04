import * as Linking from "expo-linking";
import { Link } from "expo-router";
import { useState } from "react";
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
import { formStyles } from "../../components/ui/formStyles";
import { Colors, FontSize, Spacing } from "../../constants/theme";
import { resetPasswordForEmail, translateAuthError } from "../../lib/auth";

export default function ForgotPasswordScreen() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleReset() {
        if (!email) {
            setError("Veuillez saisir votre adresse email.");
            return;
        }
        setLoading(true);
        setError(null);
        try {
            await resetPasswordForEmail(
                email.trim(),
                Linking.createURL("reset-password"),
            );
            setSent(true);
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
                        {sent ? (
                            <>
                                <Text
                                    style={formStyles.formSuccess}
                                    accessibilityRole="alert"
                                    accessibilityLiveRegion="polite"
                                >
                                    Un email de réinitialisation a été envoyé.
                                    Vérifie ta boîte mail.
                                </Text>
                                <Link href="/(auth)/login" asChild>
                                    <TouchableOpacity
                                        style={formStyles.button}
                                        accessibilityRole="link"
                                        accessibilityLabel="Retour à la connexion"
                                    >
                                        <Text style={formStyles.buttonText}>
                                            Retour à la connexion
                                        </Text>
                                    </TouchableOpacity>
                                </Link>
                            </>
                        ) : (
                            <>
                                <Text style={styles.description}>
                                    Saisis ton adresse email et nous t'enverrons
                                    un lien pour réinitialiser ton mot de passe.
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
                                <TextInput
                                    style={formStyles.input}
                                    placeholder="Email"
                                    placeholderTextColor={`${Colors.ink}55`}
                                    value={email}
                                    onChangeText={setEmail}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    autoComplete="email"
                                    textContentType="emailAddress"
                                    returnKeyType="done"
                                    onSubmitEditing={handleReset}
                                    accessibilityLabel="Adresse email"
                                />
                                <TouchableOpacity
                                    style={formStyles.button}
                                    onPress={handleReset}
                                    disabled={loading}
                                    accessibilityRole="button"
                                    accessibilityLabel="Envoyer le lien de réinitialisation"
                                    accessibilityState={{ disabled: loading }}
                                >
                                    {loading ? (
                                        <ActivityIndicator
                                            color={Colors.onPrimary}
                                        />
                                    ) : (
                                        <Text style={formStyles.buttonText}>
                                            Envoyer le lien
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
