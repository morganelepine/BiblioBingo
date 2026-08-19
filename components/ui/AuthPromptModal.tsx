import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    Spacing,
} from "../../constants/theme";
import { AuthCTAButtons } from "./AuthCTAButtons";
import { CenteredModal } from "./CenteredModal";

type Props = {
    visible: boolean;
    onClose: () => void;
    message?: string;
};

const DEFAULT_MESSAGE = "Connecte-toi pour compléter les grilles de bingos.";

export function AuthPromptModal({
    visible,
    onClose,
    message = DEFAULT_MESSAGE,
}: Readonly<Props>) {
    return (
        <CenteredModal visible={visible} onClose={onClose} inset={Spacing.xxl}>
            <View style={styles.card}>
                <Image
                    source={require("../../assets/badges/12-bingo.png")}
                    style={styles.image}
                    contentFit="contain"
                    cachePolicy="memory"
                    accessible={false}
                />
                <Text style={styles.message}>{message}</Text>
                <AuthCTAButtons onClick={onClose} />
            </View>
        </CenteredModal>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.canvas,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        width: "100%",
        alignItems: "center",
        gap: Spacing.sm,
    },
    image: {
        width: 80,
        height: 80,
    },
    message: {
        paddingTop: Spacing.sm,
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodyXs,
        color: Colors.inkFaint,
        textAlign: "center",
        letterSpacing: 0.4,
        textTransform: "uppercase",
    },
});
