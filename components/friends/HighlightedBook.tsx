import { StyleSheet, Text, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";

type Props = {
    eyebrow: string;
    title: string;
    author?: string | null;
    /** Block colour; `inverse` puts light text on a dark block. */
    color: string;
    inverse?: boolean;
};

/** A friend's book singled out above their library (in progress, favourite). */
export function HighlightedBook({
    eyebrow,
    title,
    author,
    color,
    inverse = false,
}: Readonly<Props>) {
    const ink = { color: inverse ? Colors.inverseInk : Colors.ink };
    return (
        <View
            style={[styles.section, { backgroundColor: color }]}
            accessible
            accessibilityLabel={`${eyebrow} : ${title}${author ? `, de ${author}` : ""}`}
        >
            <View
                style={[
                    styles.eyebrow,
                    inverse ? styles.eyebrowInverse : styles.eyebrowDefault,
                ]}
            >
                <Text style={[styles.eyebrowText, ink]}>{eyebrow}</Text>
            </View>
            <Text style={[styles.title, ink]}>{title}</Text>
            {author ? (
                <Text style={[styles.author, ink]}>de {author}</Text>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    section: {
        borderRadius: BorderRadius.md,
        padding: Spacing.md,
        marginBottom: Spacing.md,
    },
    eyebrow: {
        borderRadius: BorderRadius.pill,
        paddingHorizontal: Spacing.xs,
        paddingVertical: 3,
        alignSelf: "flex-start",
        marginBottom: Spacing.sm,
    },
    eyebrowInverse: { backgroundColor: "rgba(255,255,255,0.15)" },
    eyebrowDefault: { backgroundColor: "rgba(0,0,0,0.08)" },
    eyebrowText: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        fontWeight: FontWeight.bold,
        letterSpacing: 1.2,
        textTransform: "uppercase",
    },
    title: {
        fontSize: FontSize.body,
        fontWeight: FontWeight.bold,
        letterSpacing: 0.4,
    },
    author: { fontSize: FontSize.bodyXs },
});
