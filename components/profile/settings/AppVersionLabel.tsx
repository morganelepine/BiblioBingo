import Constants from "expo-constants";
import { StyleSheet } from "react-native";
import { Text } from "../../ui/Text";
import { Colors, FontSize, Spacing } from "../../../constants/theme";

/** Handy when reporting a bug or checking whether an update landed. */
export function AppVersionLabel() {
    const version = Constants.expoConfig?.version ?? "—";

    return (
        <Text style={styles.text} accessibilityLabel={`Version ${version}`}>
            Version {version}
        </Text>
    );
}

const styles = StyleSheet.create({
    text: {
        fontSize: FontSize.caption,
        color: Colors.inkFaint,
        textAlign: "center",
        letterSpacing: 0.4,
        marginTop: Spacing.lg,
        marginBottom: Spacing.xs,
    },
});
