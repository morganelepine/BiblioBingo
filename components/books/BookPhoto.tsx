import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontWeight,
    Shadow,
    Spacing,
} from "../../constants/theme";
import { CardIcon, JOKER_CARD } from "../ui/CardIcon";
import { Tape } from "../ui/Tape";
import { Text } from "../ui/Text";

export const COVER_RATIO = 2 / 3;
// Room around the photo for its shadow, its tilt and its tape.
const MARGIN = 6;
const JOKER_RATIO = 0.8;
const TILTS = [-2.5, 2, -1.5, 2.5, -2];

type Props = {
    /** Written on a paper label, as large as a cover, when there is no cover to
     * show; a book is drawn on it instead when the title is already beside. */
    title?: string;
    coverUrl?: string;
    /** Draws the joker card's cat above the title. */
    isJoker?: boolean;
    /** Holds the photo on the page; without it, the photo stands straight. */
    tapeColor?: string;
    /** Varies the tilt from one taped photo to the next. */
    position?: number;
    /** The room to fit in. */
    width: number;
    height: number;
    /** Takes all the room given: there is already some around. */
    fill?: boolean;
    /** Leans less, for the large grids: too many crooked photos look messy. */
    calm?: boolean;
};

/** A book as a photo, leaning when a tape holds it. Decorative. */
export function BookPhoto({
    title,
    coverUrl,
    isJoker = false,
    tapeColor,
    position = 0,
    width,
    height,
    fill = false,
    calm = false,
}: Readonly<Props>) {
    const margins = fill ? 0 : 2 * MARGIN;
    const frameWidth = Math.min(
        width - margins,
        (height - margins) * COVER_RATIO,
    );
    const tilt = tapeColor
        ? TILTS[position % TILTS.length] * (calm ? 0.5 : 1)
        : 0;

    return (
        <View
            style={[
                coverUrl ? styles.photo : styles.label,
                {
                    width: frameWidth,
                    height: frameWidth / COVER_RATIO,
                    transform: [{ rotate: `${tilt}deg` }],
                },
            ]}
        >
            {coverUrl ? (
                <Image
                    source={{ uri: coverUrl }}
                    style={styles.cover}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                    accessible={false}
                />
            ) : (
                <>
                    {isJoker && (
                        <CardIcon
                            cardType={JOKER_CARD}
                            size={frameWidth * JOKER_RATIO}
                            tintColor={Colors.inverseInk}
                        />
                    )}
                    {title ? (
                        <Text style={styles.title} numberOfLines={5}>
                            {title}
                        </Text>
                    ) : (
                        <Ionicons
                            name="book-outline"
                            size={20}
                            color={Colors.inverseInk}
                        />
                    )}
                </>
            )}
            {tapeColor && <Tape color={tapeColor} style={styles.tape} />}
        </View>
    );
}

const styles = StyleSheet.create({
    photo: {
        backgroundColor: Colors.canvas,
        borderRadius: BorderRadius.xs,
        boxShadow: Shadow.paper,
        padding: Spacing.xxs,
    },
    cover: { flex: 1, borderRadius: BorderRadius.xs },
    label: {
        backgroundColor: Colors.blockNavy,
        borderRadius: BorderRadius.xs,
        boxShadow: Shadow.paper,
        paddingHorizontal: Spacing.xxs,
        paddingTop: Spacing.sm,
        paddingBottom: Spacing.xxs,
        alignItems: "center",
        justifyContent: "center",
    },
    title: {
        fontSize: FontSize.caption,
        lineHeight: 16,
        fontWeight: FontWeight.bold,
        color: Colors.inverseInk,
        textAlign: "center",
    },
    tape: { top: -7, width: 44, height: 15, alignSelf: "center" },
});
