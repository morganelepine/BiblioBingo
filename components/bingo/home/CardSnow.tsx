import { Image } from "expo-image";
import { StyleSheet } from "react-native";
import { BorderRadius } from "../../../constants/theme";

const SNOW = require("../../../assets/seasonal/main-card-snow.png");

// The image is drawn in two halves so the snow keeps its size on tall cards.
const EDGES = ["top", "bottom"] as const;

export function CardSnow() {
    return EDGES.map((edge) => (
        <Image
            key={edge}
            source={SNOW}
            style={[styles.half, styles[edge]]}
            contentFit="cover"
            contentPosition={edge}
            cachePolicy="memory"
            accessible={false}
        />
    ));
}

const styles = StyleSheet.create({
    half: {
        position: "absolute",
        left: 0,
        right: 0,
        aspectRatio: 1080 / 225,
    },
    top: {
        top: 0,
        borderTopLeftRadius: BorderRadius.sm,
        borderTopRightRadius: BorderRadius.sm,
    },
    bottom: {
        bottom: 0,
        borderBottomLeftRadius: BorderRadius.sm,
        borderBottomRightRadius: BorderRadius.sm,
    },
});
