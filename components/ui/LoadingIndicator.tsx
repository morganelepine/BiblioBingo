import { Image } from "expo-image";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Colors } from "../../constants/theme";
import { useSeason } from "../../lib/season";

const LOGO = require("../../assets/logo_bibliobingo.png");
const CHRISTMAS_LOGO = require("../../assets/seasonal/logo-white-christmas.png");

export function LoadingIndicator() {
    const isChristmas = useSeason() === "christmas";

    return (
        <View style={styles.center}>
            <Image
                source={isChristmas ? CHRISTMAS_LOGO : LOGO}
                style={isChristmas ? styles.logoChristmas : styles.logo}
                contentFit="contain"
                cachePolicy="memory"
                accessible={false}
            />
            <ActivityIndicator
                size="large"
                color={isChristmas ? Colors.christmasRed : Colors.blockPeriwinkle}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    logo: { width: 80, height: 80 },
    logoChristmas: { width: 80, height: 150 },
});
