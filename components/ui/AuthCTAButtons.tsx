import { useRouter } from "expo-router";
import { TouchableOpacity, StyleSheet } from "react-native";
import { formStyles } from "./formStyles";
import { Text } from "./Text";
import { Spacing } from "../../constants/theme";

export function AuthCTAButtons({
    onClick,
}: Readonly<{ onClick?: () => void }>) {
    const router = useRouter();

    function navigate(path: "/(auth)/login" | "/(auth)/register") {
        onClick?.();
        setTimeout(() => router.push(path), 0);
    }

    return (
        <>
            <TouchableOpacity
                style={[formStyles.button, styles.loginButton]}
                onPress={() => navigate("/(auth)/login")}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel="Se connecter"
            >
                <Text style={formStyles.buttonText}>Se connecter</Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={formStyles.link}
                onPress={() => navigate("/(auth)/register")}
                activeOpacity={0.7}
                accessibilityRole="link"
                accessibilityLabel="Pas encore de compte ? S'inscrire"
            >
                <Text style={formStyles.linkText}>
                    {"Pas encore de compte ?\nS'inscrire"}
                </Text>
            </TouchableOpacity>
        </>
    );
}

const styles = StyleSheet.create({
    loginButton: {
        alignSelf: "center",
        paddingHorizontal: Spacing.xl,
    },
});
