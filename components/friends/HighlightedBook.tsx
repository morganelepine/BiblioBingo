import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontWeight,
    Shadow,
    Spacing,
} from "../../constants/theme";
import { BookPhoto } from "../books/BookPhoto";
import { paperStyles } from "../ui/paperStyles";
import { TapeLabel } from "../ui/TapeLabel";
import { Text } from "../ui/Text";

const PHOTO_AREA = { width: 70, height: 98 };

type Props = {
    label: string;
    title: string;
    author?: string | null;
    coverUrl?: string;
    /** The favourite book: a heart stands for the cover, which it never has. */
    favorite?: boolean;
    onPress: () => void;
};

/** A friend's book singled out above their library (in progress, favourite). */
export function HighlightedBook({
    label,
    title,
    author,
    coverUrl,
    favorite = false,
    onPress,
}: Readonly<Props>) {
    return (
        <TouchableOpacity
            style={[
                paperStyles.card,
                styles.card,
                favorite ? styles.favorite : styles.reading,
            ]}
            onPress={onPress}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={`${label} : ${title}${author ? `, de ${author}` : ""}`}
        >
            {favorite ? (
                <View style={styles.heart}>
                    <Ionicons
                        name="heart"
                        size={36}
                        color={Colors.accentCoral}
                    />
                </View>
            ) : (
                <BookPhoto
                    coverUrl={coverUrl}
                    width={PHOTO_AREA.width}
                    height={PHOTO_AREA.height}
                />
            )}
            <View style={styles.texts}>
                <Text style={styles.title} numberOfLines={3}>
                    {title}
                </Text>
                {author ? <Text style={styles.author}>{author}</Text> : null}
            </View>
            <TapeLabel
                label={label}
                color={favorite ? Colors.blockSky : Colors.blockSalmon}
            />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
        paddingHorizontal: Spacing.sm,
        // Room for the tape, astride the top edge.
        marginTop: Spacing.xs,
        marginBottom: Spacing.md,
    },
    reading: { backgroundColor: Colors.blockPeriwinkle },
    favorite: { backgroundColor: Colors.blockSalmon },
    // As large as the photos below, for the titles to line up.
    heart: {
        width: PHOTO_AREA.width - Spacing.sm,
        height: PHOTO_AREA.height - Spacing.sm,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: Colors.canvas,
        borderRadius: BorderRadius.xs,
        boxShadow: Shadow.paper,
    },
    texts: { flex: 1, gap: Spacing.xxs },
    title: {
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
    author: { fontSize: FontSize.caption, color: Colors.inkSubtle },
});
