import { StyleSheet, View } from "react-native";
import { Text } from "../ui/Text";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import { PillBadge, pillBadgeStyles } from "../ui/PillBadge";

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
            <PillBadge
                label={eyebrow}
                tone={inverse ? "onDark" : "onLight"}
                style={pillBadgeStyles.leading}
            />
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
    title: {
        fontSize: FontSize.body,
        fontWeight: FontWeight.bold,
        letterSpacing: 0.4,
    },
    author: { fontSize: FontSize.bodyXs },
});
