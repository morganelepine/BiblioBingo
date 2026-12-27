import { Ionicons } from "@expo/vector-icons";
import { Link, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, TouchableOpacity } from "react-native";
import { AuthScreen } from "../../components/ui/AuthScreen";
import { PasswordInput } from "../../components/ui/PasswordInput";
import { formStyles } from "../../components/ui/formStyles";
import { Text } from "../../components/ui/Text";
import { TextInput } from "../../components/ui/TextInput";
import { Colors, FontSize, Spacing } from "../../constants/theme";
import { signInWithEmail, translateAuthError } from "../../lib/auth";
import {
    clearCredentials,
    loadCredentials,
    saveCredentials,
} from "../../lib/credentials";

export default function LoginScreen() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [remember, setRemember] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const { registered, passwordReset } = useLocalSearchParams<{
        registered?: string;
        passwordReset?: string;
    }>();
    const passwordRef = useRef<TextInput>(null);

    useFocusEffect(
        useCallback(() => {
            setError(null);
        }, []),
    );

    useEffect(() => {
        loadCredentials().then((saved) => {
            if (saved) {
                setEmail(saved.email);
                setPassword(saved.password);
                setRemember(true);
            }
        });
    }, []);

    async function handleLogin() {
        if (!email || !password) {
            setError("Il manque un champ : remplis-les tous pour continuer.");
            return;
        }
        setLoading(true);
        setError(null);
        try {
            await signInWithEmail(email.trim(), password);
            if (remember) {
                await saveCredentials(email.trim(), password);
            } else {
                await clearCredentials();
            }
        } catch (e) {
            setError(translateAuthError(e));
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthScreen
            heroColor={Colors.blockMauve}
            title="Connexion"
            error={error}
            success={
                registered
                    ? "Inscription réussie ! Vérifie ton email pour confirmer ton compte."
                    : passwordReset
                      ? "Ton nouveau mot de passe est enregistré : tu peux te connecter."
                      : undefined
            }
        >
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
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
                accessibilityLabel="Adresse email"
            />

            <PasswordInput
                ref={passwordRef}
                value={password}
                onChangeText={setPassword}
                autoComplete="current-password"
                textContentType="password"
                returnKeyType="done"
                onSubmitEditing={handleLogin}
            />

            <Link href="/(auth)/forgot-password" asChild>
                <TouchableOpacity
                    style={styles.link}
                    accessibilityRole="link"
                    accessibilityLabel="Mot de passe oublié ?"
                >
                    <Text style={styles.linkText}>Mot de passe oublié ?</Text>
                </TouchableOpacity>
            </Link>

            <TouchableOpacity
                style={styles.rememberRow}
                onPress={() => setRemember((v) => !v)}
                accessibilityRole="checkbox"
                accessibilityLabel="Se souvenir de moi"
                accessibilityState={{ checked: remember }}
            >
                <Ionicons
                    name={remember ? "checkbox" : "square-outline"}
                    size={20}
                    color={remember ? Colors.ink : Colors.inkSubtle}
                />
                <Text style={styles.rememberText}>Se souvenir de moi</Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={formStyles.button}
                onPress={handleLogin}
                disabled={loading}
                accessibilityRole="button"
                accessibilityLabel="Se connecter"
                accessibilityState={{ disabled: loading }}
            >
                {loading ? (
                    <ActivityIndicator color={Colors.onPrimary} />
                ) : (
                    <Text style={formStyles.buttonText}>Se connecter</Text>
                )}
            </TouchableOpacity>

            <Link href="/(auth)/register" asChild>
                <TouchableOpacity
                    style={formStyles.link}
                    accessibilityRole="link"
                    accessibilityLabel="Pas encore de compte ? S'inscrire"
                >
                    <Text style={formStyles.linkText}>
                        Pas encore de compte ? S'inscrire
                    </Text>
                </TouchableOpacity>
            </Link>
        </AuthScreen>
    );
}

const styles = {
    link: {
        paddingBottom: Spacing.sm,
    },
    linkText: {
        fontSize: FontSize.caption,
        color: Colors.inkSubtle,
        letterSpacing: 0.4,
        textDecorationLine: "underline" as const,
        fontStyle: "italic" as const,
    },
    rememberRow: {
        flexDirection: "row" as const,
        alignItems: "center" as const,
        gap: Spacing.xs,
    },
    rememberText: {
        fontSize: FontSize.bodyXs,
        color: Colors.inkSubtle,
        letterSpacing: 0.4,
    },
};
