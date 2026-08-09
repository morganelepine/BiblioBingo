import { Image } from "expo-image";
import { ImageSourcePropType, StyleSheet, Text } from "react-native";

type Props = {
    /** Local artwork keyed by the entity's `code` (e.g. BADGE_IMAGES, CARD_IMAGES). */
    images: Record<string, ImageSourcePropType>;
    code: string;
    /** Emoji fallback carried by the entity itself, used when no local image matches its code. */
    icon?: string;
    /** Last-resort fallback when the entity has no `icon` of its own either. */
    fallbackIcon: string;
    size: number;
};

/** Renders an entity's local artwork looked up by code,
 * falling back to its own `icon` emoji, then to `fallbackIcon`.
 * Shared by BadgeIcon and CardIcon. */
export function ArtworkIcon({
    images,
    code,
    icon,
    fallbackIcon,
    size,
}: Readonly<Props>) {
    const image = images[code];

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
            {icon ?? fallbackIcon}
        </Text>
    );
}

const styles = StyleSheet.create({
    emoji: {
        textAlign: "center",
    },
});
