import { StyleSheet, View } from "react-native";
import { Text } from "./Text";
import { Screen } from "./Screen";
import type { HeroCat } from "../../lib/heroCats";
import { Colors, FontSize, Spacing } from "../../constants/theme";
import { AuthCTAButtons } from "./AuthCTAButtons";
import { PageHero } from "./PageHero";

type Props = {
    title: string;
    cat: HeroCat;
    message: string;
};

export function GuestGate({
    title,
    cat,
    message,
}: Readonly<Props>) {
    return (
        <Screen edges={["top"]}>
            <View style={styles.container}>
                <PageHero title={title} cat={cat} />

                <View style={styles.body}>
                    <Text style={styles.message}>{message}</Text>
                    <AuthCTAButtons />
                </View>
            </View>
        </Screen>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: Spacing.md },
    body: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        gap: Spacing.md,
    },
    message: {
        fontSize: FontSize.bodyXs,
        color: Colors.inkFaint,
        textAlign: "center",
        letterSpacing: 0.4,
        textTransform: "uppercase",
        marginTop: Spacing.xs,
    },
});
