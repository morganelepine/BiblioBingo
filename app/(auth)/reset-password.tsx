import { useLocalSearchParams, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { AuthScreen } from "../../components/ui/AuthScreen";
import { PasswordInput } from "../../components/ui/PasswordInput";
import { SubmitButton } from "../../components/ui/SubmitButton";
import { TextInput } from "../../components/ui/TextInput";
import { Colors } from "../../constants/theme";
import { resetPassword, translateAuthError } from "../../lib/auth";
import { clearCredentials } from "../../lib/credentials";

const INVALID_LINK = "Ce lien n'est plus valide. Demandes-en un nouveau.";

export default function ResetPasswordScreen() {
    // The API checked the e-mailed link and redirected here with
    // ?token=… if it's valid, ?error=INVALID_TOKEN otherwise.
    const { token } = useLocalSearchParams<{ token?: string }>();
    const router = useRouter();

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

    if (!token) {
        return (
            <AuthScreen
                color={Colors.blockSalmon}
                cat="stats"
                error={INVALID_LINK}
            >
                <SubmitButton
                    label="Renvoyer un lien"
                    accessibilityLabel="Renvoyer un lien"
                    onPress={() => router.replace("/(auth)/forgot-password")}
                    pending={false}
                />
            </AuthScreen>
        );
    }

    return (
        <AuthScreen
            color={Colors.blockSalmon}
            cat="stats"
            description="Choisis un nouveau mot de passe d'au moins 10 caractères."
            error={error}
        >
            <PasswordInput
                value={password}
                onChangeText={setPassword}
                placeholder="Nouveau mot de passe"
                accessibilityLabel="Nouveau mot de passe"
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
                onSubmitEditing={handleUpdate}
            />
            <SubmitButton
                label="Enregistrer"
                accessibilityLabel="Enregistrer le nouveau mot de passe"
                onPress={handleUpdate}
                pending={loading}
            />
        </AuthScreen>
    );
}
