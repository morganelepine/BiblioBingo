import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors, FontFamily, FontSize, Spacing } from "../../constants/theme";
import { AuthCTAButtons } from "./AuthCTAButtons";
import { PageHero } from "./PageHero";

type Props = {
    color: string;
    eyebrow?: string;
    title: string;
    message: string;
};

export function GuestGate({
    color,
    eyebrow = "BiblioBingo",
    title,
    message,
}: Readonly<Props>) {
    return (
        <SafeAreaView style={styles.safe} edges={["top"]}>
            <View style={styles.container}>
                <PageHero color={color} eyebrow={eyebrow} title={title} />

                <View style={styles.body}>
                    <Image
                        source={require("../../assets/badges/12-bingo.png")}
                        style={styles.image}
                        contentFit="contain"
                        cachePolicy="memory"
                        accessible={false}
                    />
                    <Text style={styles.message}>{message}</Text>
                    <AuthCTAButtons />
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.canvas },
    container: { flex: 1, padding: Spacing.md },
    body: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        gap: Spacing.md,
    },
    image: {
        width: 100,
        height: 100,
    },
    message: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodyXs,
        color: Colors.inkFaint,
        textAlign: "center",
        letterSpacing: 0.4,
        textTransform: "uppercase",
        marginTop: Spacing.xs,
    },
});
