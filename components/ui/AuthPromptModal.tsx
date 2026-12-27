import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import { Text } from "./Text";
import { Colors, FontSize, Spacing } from "../../constants/theme";
import { AuthCTAButtons } from "./AuthCTAButtons";
import { CenteredModal } from "./CenteredModal";
import { paperStyles } from "./paperStyles";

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
            <View style={paperStyles.modal}>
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
    image: {
        width: 80,
        height: 80,
    },
    message: {
        paddingTop: Spacing.sm,
        fontSize: FontSize.bodyXs,
        color: Colors.inkFaint,
        textAlign: "center",
        letterSpacing: 0.4,
        textTransform: "uppercase",
    },
});
