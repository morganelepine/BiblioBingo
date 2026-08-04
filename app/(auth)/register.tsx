import * as Linking from "expo-linking";
import { Link, useRouter } from "expo-router";
import { useRef, useState } from "react";
import {
    ActivityIndicator,
    Text,
    TextInput,
    TouchableOpacity,
} from "react-native";
import { AuthScreen } from "../../components/ui/AuthScreen";
import { PasswordInput } from "../../components/ui/PasswordInput";
import { formStyles } from "../../components/ui/formStyles";
import { Colors } from "../../constants/theme";
import { signUpWithEmail, translateAuthError } from "../../lib/auth";

export default function RegisterScreen() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const router = useRouter();
    const passwordRef = useRef<TextInput>(null);
    const confirmRef = useRef<TextInput>(null);

    async function handleRegister() {
        if (!email || !password || !confirm) {
            setError("Veuillez remplir tous les champs.");
            return;
        }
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
            await signUpWithEmail(
                email.trim(),
                password,
                Linking.createURL("login"),
            );
            router.replace({
                pathname: "/(auth)/login",
                params: { registered: "1" },
            });
        } catch (e) {
            setError(translateAuthError(e));
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthScreen
            heroColor={Colors.blockBlue}
            title="Inscription"
            error={error}
        >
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
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                accessibilityLabel="Adresse email"
            />

            <PasswordInput
                ref={passwordRef}
                value={password}
                onChangeText={setPassword}
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="next"
                onSubmitEditing={() => confirmRef.current?.focus()}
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
                onSubmitEditing={handleRegister}
            />

            <TouchableOpacity
                style={formStyles.button}
                onPress={handleRegister}
                disabled={loading}
                accessibilityRole="button"
                accessibilityLabel="S'inscrire"
                accessibilityState={{ disabled: loading }}
            >
                {loading ? (
                    <ActivityIndicator color={Colors.onPrimary} />
                ) : (
                    <Text style={formStyles.buttonText}>S'inscrire</Text>
                )}
            </TouchableOpacity>

            <Link href="/(auth)/login" asChild>
                <TouchableOpacity
                    style={formStyles.link}
                    accessibilityRole="link"
                    accessibilityLabel="Déjà un compte ? Se connecter"
                >
                    <Text style={formStyles.linkText}>
                        Déjà un compte ? Se connecter
                    </Text>
                </TouchableOpacity>
            </Link>
        </AuthScreen>
    );
}
