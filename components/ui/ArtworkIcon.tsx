import { Image } from "expo-image";
import { ImageSourcePropType, StyleSheet } from "react-native";
import { Text } from "./Text";

type Props = {
    images: Record<string, ImageSourcePropType>;
    code: string;
    icon?: string;
    fallbackIcon: string;
    size: number;
    /** Redraws the artwork in this color; its own colors by default. */
    tintColor?: string;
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
    tintColor,
}: Readonly<Props>) {
    const image = images[code];

    if (image) {
        return (
            <Image
                source={image}
                style={{ width: size, height: size }}
                contentFit="contain"
                tintColor={tintColor}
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
