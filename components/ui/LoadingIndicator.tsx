import { Image } from "expo-image";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Colors } from "../../constants/theme";
import { getSeason } from "../../lib/season";

// Resolved once at launch, like the rest of the seasonal artwork.
const IS_CHRISTMAS = getSeason() === "christmas";
const LOGO = IS_CHRISTMAS
    ? require("../../assets/seasonal/logo-white-christmas.png")
    : require("../../assets/logo_bibliobingo.png");

export function LoadingIndicator() {
    return (
        <View style={styles.center}>
            <Image
                source={LOGO}
                style={IS_CHRISTMAS ? styles.logoChristmas : styles.logo}
                contentFit="contain"
                cachePolicy="memory"
                accessible={false}
            />
            <ActivityIndicator
                size="large"
                color={IS_CHRISTMAS ? Colors.christmasRed : Colors.blockMauve}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    logo: { width: 80, height: 80 },
    logoChristmas: { width: 80, height: 150 },
});
