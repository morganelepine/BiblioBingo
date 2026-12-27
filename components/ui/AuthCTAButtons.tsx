import { useRouter } from "expo-router";
import { TouchableOpacity } from "react-native";
import { AuthButton } from "./AuthButton";
import { formStyles } from "./formStyles";
import { Text } from "./Text";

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
            <AuthButton
                label="Se connecter"
                onPress={() => navigate("/(auth)/login")}
            />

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
