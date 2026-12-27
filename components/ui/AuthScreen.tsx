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
import { PaperCard } from "./PaperCard";
import { Screen } from "./Screen";
import { Colors, FontFamily, FontSize, Spacing } from "../../constants/theme";
import { getHeroCats, type HeroCat } from "../../lib/heroCats";
import { useSeason } from "../../lib/season";
import { formStyles } from "./formStyles";

type Props = {
    /** Fills the screen, around the sheet of paper. */
    color: string;
    /** Stands on the sheet's top edge; the logo is shown without it. */
    cat?: HeroCat;
    /** Left out when the navigation bar already shows it. */
    title?: string;
    description?: string;
    error?: string | null;
    success?: string | null;
    children: ReactNode;
};

/** Signing in, signing up and the password: a form on a sheet of paper. */
export function AuthScreen({
    color,
    cat,
    title,
    description,
    error,
    success,
    children,
}: Readonly<Props>) {
    const cats = getHeroCats(useSeason());

    return (
        <Screen
            edges={title ? ["top", "bottom"] : ["bottom"]}
            style={{ backgroundColor: color }}
        >
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === "ios" ? "padding" : "height"}
            >
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    keyboardShouldPersistTaps="handled"
                >
                    {cat ? (
                        <Image
                            source={cats[cat]}
                            style={styles.cat}
                            contentFit="contain"
                            contentPosition="bottom"
                            cachePolicy="memory"
                            accessible={false}
                        />
                    ) : (
                        <Image
                            source={require("../../assets/new-logo-full-white.png")}
                            style={styles.logo}
                            contentFit="contain"
                            cachePolicy="memory"
                            accessible={false}
                        />
                    )}
                    <PaperCard style={styles.sheet}>
                        {title ? (
                            <Text
                                style={styles.title}
                                accessibilityRole="header"
                            >
                                {title}
                            </Text>
                        ) : null}
                        {description ? (
                            <Text style={styles.description}>
                                {description}
                            </Text>
                        ) : null}
                        {error ? (
                            <Text
                                style={formStyles.formError}
                                accessibilityRole="alert"
                                accessibilityLiveRegion="assertive"
                            >
                                {error}
                            </Text>
                        ) : null}
                        {success ? (
                            <Text
                                style={formStyles.formSuccess}
                                accessibilityRole="alert"
                                accessibilityLiveRegion="polite"
                            >
                                {success}
                            </Text>
                        ) : null}
                        {children}
                    </PaperCard>
                </ScrollView>
            </KeyboardAvoidingView>
        </Screen>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1 },
    scroll: { flexGrow: 1, padding: Spacing.md, paddingBottom: Spacing.xxl },
    logo: {
        width: 200,
        height: 140,
        alignSelf: "center",
        marginVertical: Spacing.lg,
    },
    cat: {
        width: 132,
        height: 124,
        alignSelf: "flex-end",
        marginRight: Spacing.sm,
    },
    sheet: { padding: Spacing.lg, gap: Spacing.md },
    title: {
        fontSize: FontSize.headline,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
    },
    description: {
        fontSize: FontSize.bodySm,
        color: Colors.inkSubtle,
        lineHeight: 22,
    },
});
