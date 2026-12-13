import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";
import {
    BorderRadius,
    Colors,
    CoverSize,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";

type Props = {
    title: string;
    authors: string[];
    coverUrl: string | null;
    status: "read" | "reading" | null;
};

const STATUS_LABEL = { read: "Livre lu", reading: "En cours" } as const;

export function WorkHero({
    title,
    authors,
    coverUrl,
    status,
}: Readonly<Props>) {
    return (
        <View style={styles.hero}>
            {coverUrl ? (
                <Image
                    source={{ uri: coverUrl }}
                    style={styles.cover}
                    contentFit="cover"
                    accessible={false}
                />
            ) : null}
            <View style={styles.text}>
                {status ? (
                    <Text style={styles.badge}>{STATUS_LABEL[status]}</Text>
                ) : null}
                <Text style={styles.title} accessibilityRole="header">
                    {title}
                </Text>
                {authors.length > 0 ? (
                    <Text style={styles.authors}>{authors.join(", ")}</Text>
                ) : null}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    hero: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.md,
        backgroundColor: Colors.blockBlue,
        borderRadius: BorderRadius.lg,
        padding: Spacing.md,
        marginBottom: Spacing.md,
    },
    cover: {
        ...CoverSize.hero,
        borderRadius: BorderRadius.sm,
        backgroundColor: Colors.hairline,
    },
    text: {
        flex: 1,
        gap: Spacing.xs,
        alignItems: "flex-start",
    },
    badge: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodyXxs,
        color: Colors.onPrimary,
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.pill,
        paddingHorizontal: Spacing.sm,
        paddingVertical: Spacing.xxs,
        overflow: "hidden",
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
    title: {
        fontSize: FontSize.bodyXl,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
        letterSpacing: -0.5,
    },
    authors: {
        fontSize: FontSize.bodyXs,
        color: Colors.inkSecondary,
    },
});
