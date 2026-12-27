import { Image } from "expo-image";
import { type ReactNode } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    View,
} from "react-native";
import { Text } from "./Text";
import { Screen } from "./Screen";
import { Colors, FontFamily, FontSize, Spacing } from "../../constants/theme";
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
        <Screen edges={["top"]}>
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
        </Screen>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1 },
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
        fontSize: FontSize.displayMd,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
        lineHeight: 54,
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
