import { StyleSheet, View } from "react-native";
import { tapeColor } from "../../../lib/gridArtwork";
import { Text } from "../../ui/Text";
import { BookPhoto } from "../BookPhoto";
import {
    BorderRadius,
    Colors,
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

const PHOTO_SIZE = { width: 116, height: 168 };

const STATUS_LABEL = { read: "Livre lu", reading: "En cours" } as const;

export function WorkHero({
    title,
    authors,
    coverUrl,
    status,
}: Readonly<Props>) {
    return (
        <View style={styles.hero}>
            <BookPhoto
                coverUrl={coverUrl ?? undefined}
                tapeColor={tapeColor(Colors.blockPowder)}
                width={PHOTO_SIZE.width}
                height={PHOTO_SIZE.height}
            />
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
        backgroundColor: Colors.blockPowder,
        borderRadius: BorderRadius.sm,
        padding: Spacing.md,
        marginBottom: Spacing.md,
    },
    text: {
        flex: 1,
        gap: Spacing.xs,
        alignItems: "flex-start",
    },
    badge: {
        fontSize: FontSize.caption,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
        backgroundColor: Colors.canvas,
        borderRadius: BorderRadius.xs,
        paddingHorizontal: Spacing.xs,
        paddingVertical: Spacing.xxs,
        overflow: "hidden",
    },
    title: {
        fontSize: FontSize.bodyLg,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
    },
    authors: {
        fontSize: FontSize.bodyXs,
        color: Colors.inkSecondary,
    },
});
