import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import { Spacing } from "../../constants/theme";
import { useSeason } from "../../lib/season";

// Cropped to the drawing: a blank edge would lift the cat off the block.
const CAT = require("../../assets/cats/header.png");
const CHRISTMAS_CAT = require("../../assets/cats/header-christmas.png");

/** The cat lying across the reading block's edge. Decorative. */
export function ReadingHeader() {
    const isChristmas = useSeason() === "christmas";
    return (
        <View style={styles.header}>
            <Image
                source={isChristmas ? CHRISTMAS_CAT : CAT}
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
    header: {
        alignItems: "flex-end",
        paddingRight: Spacing.xs,
        // How far the cat hangs over the block, above which it is drawn.
        marginBottom: -40,
        zIndex: 1,
        pointerEvents: "none",
    },
    cat: { width: 124, height: 88 },
});
