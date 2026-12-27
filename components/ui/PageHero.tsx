import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import { Text } from "./Text";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    Spacing,
} from "../../constants/theme";
import { getHeroCats, type HeroCat } from "../../lib/heroCats";
import { useSeason } from "../../lib/season";

type Props = {
    title: string;
    /** Whose drawing stands on the block. */
    cat: HeroCat;
    subtitle?: string;
};

/** A tab's title, with its cat standing on the block's lower edge. */
export function PageHero({ title, cat, subtitle }: Readonly<Props>) {
    const cats = getHeroCats(useSeason());

    return (
        <View style={styles.hero}>
            <View style={styles.texts}>
                <Text style={styles.title} accessibilityRole="header">
                    {title}
                </Text>
                {subtitle ? (
                    <Text style={styles.subtitle}>{subtitle}</Text>
                ) : null}
            </View>
            <Image
                source={cats[cat]}
                style={styles.cat}
                contentFit="contain"
                contentPosition="bottom"
                cachePolicy="memory"
                accessible={false}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    hero: {
        flexDirection: "row",
        alignItems: "flex-end",
        backgroundColor: Colors.blockSalmon,
        borderRadius: BorderRadius.sm,
        paddingHorizontal: Spacing.md,
        // Leaves room for the ears, which stick out of the block.
        marginTop: Spacing.md,
        marginBottom: Spacing.md,
    },
    texts: {
        flex: 1,
        alignSelf: "center",
        gap: Spacing.xxs,
        paddingVertical: Spacing.md,
    },
    title: {
        fontSize: FontSize.headline,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
    },
    subtitle: { fontSize: FontSize.caption, color: Colors.inkSubtle },
    cat: { width: 108, height: 104, marginTop: -Spacing.md },
});
