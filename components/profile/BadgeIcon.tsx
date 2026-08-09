import { Image } from "expo-image";
import { StyleSheet, Text } from "react-native";
import { BADGE_IMAGES } from "../../lib/badgeImages";
import { Badge } from "../../types";

/** Renders a badge's artwork, falling back to its `icon` emoji
 * (then a generic medal) when no local image matches its code
 * e.g. a badge added in Supabase before the app ships its illustration. */
export function BadgeIcon({
    badge,
    size,
}: Readonly<{ badge: Badge; size: number }>) {
    const image = BADGE_IMAGES[badge.code];

    if (image) {
        return (
            <Image
                source={image}
                style={{ width: size, height: size }}
                contentFit="contain"
                cachePolicy="memory"
                accessible={false}
            />
        );
    }

    return (
        <Text style={[styles.emoji, { fontSize: size }]}>
            {badge.icon ?? "🏅"}
        </Text>
    );
}

const styles = StyleSheet.create({
    emoji: {
        textAlign: "center",
    },
});
