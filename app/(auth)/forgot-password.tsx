import { Link } from "expo-router";
import { useState } from "react";
import { TouchableOpacity } from "react-native";
import { AuthScreen } from "../../components/ui/AuthScreen";
import { formStyles } from "../../components/ui/formStyles";
import { SubmitButton } from "../../components/ui/SubmitButton";
import { Text } from "../../components/ui/Text";
import { TextInput } from "../../components/ui/TextInput";
import { Colors } from "../../constants/theme";
import { requestPasswordReset, translateAuthError } from "../../lib/auth";

export default function ForgotPasswordScreen() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleReset() {
        if (!email) {
            setError("Indique ton adresse e-mail pour recevoir le lien.");
            return;
        }
        setLoading(true);
        setError(null);
        try {
            await requestPasswordReset(email.trim());
            setSent(true);
        } catch (e) {
            setError(translateAuthError(e));
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthScreen
            color={Colors.blockPowder}
            cat="profile"
            description={
                sent
                    ? undefined
                    : "Saisis ton adresse email et nous t'enverrons un lien pour réinitialiser ton mot de passe."
            }
            error={error}
            success={
                sent
                    ? "Un email de réinitialisation a été envoyé. Vérifie ta boîte mail."
                    : undefined
            }
        >
            {sent ? (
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
            ) : (
                <>
                    <TextInput
                        style={formStyles.input}
                        placeholder="Email"
                        placeholderTextColor={Colors.inkFaint}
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
                    <SubmitButton
                        label="Envoyer le lien"
                        accessibilityLabel="Envoyer le lien de réinitialisation"
                        onPress={handleReset}
                        pending={loading}
                    />
                </>
            )}
        </AuthScreen>
    );
}
