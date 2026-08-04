import { Image } from "expo-image";
import { type ReactNode } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import { formStyles } from "./formStyles";

type Props = {
    heroColor: string;
    title: string;
    error?: string | null;
    success?: string | null;
    children: ReactNode;
};

export function AuthScreen({
    heroColor,
    title,
    error,
    success,
    children,
}: Readonly<Props>) {
    return (
        <SafeAreaView style={styles.flex} edges={["top"]}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === "ios" ? "padding" : "height"}
            >
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={[styles.hero, { backgroundColor: heroColor }]}>
                        <Image
                            source={require("../../assets/new-logo-full-white.png")}
                            style={styles.logoFull}
                            cachePolicy="memory"
                            accessible={false}
                        />
                        <Text style={styles.title}>{title}</Text>
                    </View>
                    <View style={styles.form}>
                        {error ? (
                            <Text
                                style={[formStyles.formError, styles.banner]}
                                accessibilityRole="alert"
                                accessibilityLiveRegion="assertive"
                            >
                                {error}
                            </Text>
                        ) : null}
                        {success ? (
                            <Text
                                style={[formStyles.formSuccess, styles.banner]}
                                accessibilityRole="alert"
                                accessibilityLiveRegion="polite"
                            >
                                {success}
                            </Text>
                        ) : null}
                        {children}
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1, backgroundColor: Colors.canvas },
    scroll: { flexGrow: 1 },
    hero: {
        paddingHorizontal: Spacing.xl,
        paddingTop: Spacing.xl,
        paddingBottom: Spacing.xxl,
    },
    logoFull: {
        width: 140,
        height: 100,
        marginBottom: Spacing.sm,
    },
    title: {
        fontSize: FontSize.displayLg,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
        letterSpacing: -3.2,
        lineHeight: 68,
    },
    form: {
        flex: 1,
        paddingHorizontal: Spacing.xl,
        paddingTop: Spacing.xl,
        paddingBottom: Spacing.xxl,
        gap: Spacing.md,
    },
    banner: {
        textAlign: "center",
        marginBottom: Spacing.sm,
    },
});
