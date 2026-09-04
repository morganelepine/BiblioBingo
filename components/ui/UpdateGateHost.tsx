import { Image } from "expo-image";
import { useState } from "react";
import {
    Linking,
    Modal,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import { useAppVersionGate } from "../../hooks/useAppVersionGate";

export function UpdateGateHost() {
    const { status, requirements } = useAppVersionGate();
    const [dismissed, setDismissed] = useState(false);

    if (!requirements || status === "ok") return null;
    if (status === "update-recommended" && dismissed) return null;

    const mandatory = status === "update-required";
    const storeUrl =
        Platform.OS === "ios"
            ? requirements.store_url_ios
            : requirements.store_url_android;

    function handleUpdate() {
        if (storeUrl) Linking.openURL(storeUrl);
    }

    return (
        <Modal
            visible
            animationType="fade"
            onRequestClose={mandatory ? undefined : () => setDismissed(true)}
            accessibilityViewIsModal
            statusBarTranslucent
        >
            <SafeAreaView style={styles.screen} accessibilityRole="alert">
                <Image
                    source={require("../../assets/logo_bibliobingo.png")}
                    style={styles.logo}
                    contentFit="contain"
                    cachePolicy="memory"
                    accessible={false}
                />
                <Text style={styles.title}>
                    {mandatory
                        ? "Mise à jour requise"
                        : "Nouvelle version disponible"}
                </Text>
                <Text style={styles.message}>
                    {requirements.update_message ??
                        (mandatory
                            ? "Une nouvelle version de BiblioBingo est nécessaire pour continuer à utiliser l'application."
                            : "Une nouvelle version de BiblioBingo est disponible.")}
                </Text>
                {!!storeUrl && (
                    <View style={styles.actions}>
                        <TouchableOpacity
                            style={[styles.buttons, styles.button]}
                            onPress={handleUpdate}
                            accessibilityRole="button"
                            accessibilityLabel="Mettre à jour l'application"
                        >
                            <Text style={styles.buttonText}>Mettre à jour</Text>
                        </TouchableOpacity>
                        {!mandatory && (
                            <TouchableOpacity
                                style={[styles.buttons, styles.buttonCancel]}
                                onPress={() => setDismissed(true)}
                                accessibilityRole="button"
                                accessibilityLabel="Plus tard"
                            >
                                <Text style={styles.buttonTextCancel}>
                                    Plus tard
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>
                )}
            </SafeAreaView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: Colors.canvas,
        alignItems: "center",
        justifyContent: "center",
        gap: Spacing.lg,
        padding: Spacing.xl,
    },
    logo: {
        width: 100,
        height: 100,
    },
    title: {
        fontSize: FontSize.body,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
        textAlign: "center",
    },
    message: {
        fontSize: FontSize.bodyXs,
        fontFamily: FontFamily.mono,
        color: Colors.inkSubtle,
        textAlign: "center",
        textTransform: "uppercase",
    },
    actions: {
        gap: Spacing.sm,
    },
    buttons: {
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.lg,
        alignItems: "center",
    },
    button: {
        backgroundColor: Colors.primary,
    },
    buttonCancel: {
        backgroundColor: "transparent",
        borderWidth: 1,
        borderColor: Colors.hairline,
    },
    buttonText: {
        fontSize: FontSize.button,
        fontWeight: FontWeight.semibold,
        color: Colors.onPrimary,
    },
    buttonTextCancel: {
        fontSize: FontSize.button,
        fontWeight: FontWeight.semibold,
        color: Colors.inkSecondary,
    },
});
