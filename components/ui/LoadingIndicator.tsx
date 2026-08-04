import { Image } from "expo-image";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Colors } from "../../constants/theme";

export function LoadingIndicator() {
    return (
        <View style={styles.center}>
            <Image
                source={require("../../assets/logo_bibliobingo.png")}
                style={styles.logo}
                contentFit="contain"
                cachePolicy="memory"
                accessible={false}
            />
            <ActivityIndicator size="large" color={Colors.blockMauve} />
        </View>
    );
}

const styles = StyleSheet.create({
    center: { flex: 1, alignItems: "center", justifyContent: "center" },
    logo: {
        width: 80,
        height: 80,
    },
});
