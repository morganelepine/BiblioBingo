import { useEffect, useState } from "react";
import {
    Modal,
    Pressable,
    StyleSheet,
    TouchableOpacity,
    View,
} from "react-native";
import { Text } from "./Text";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import {
    AppAlertButton,
    AppAlertState,
    hideAppAlert,
    subscribeAppAlert,
} from "../../lib/appAlert";

export function AppAlertHost() {
    const [state, setState] = useState<AppAlertState>(null);

    useEffect(() => subscribeAppAlert(setState), []);

    function handlePress(button: AppAlertButton) {
        hideAppAlert();
        button.onPress?.();
    }

    return (
        <Modal
            visible={state !== null}
            transparent
            animationType="fade"
            onRequestClose={hideAppAlert}
            accessibilityViewIsModal
            statusBarTranslucent
        >
            <View style={styles.overlay}>
                <Pressable
                    style={StyleSheet.absoluteFill}
                    onPress={hideAppAlert}
                    accessibilityLabel="Fermer l'alerte"
                    accessibilityRole="button"
                />
                {state && (
                    <View style={styles.card} accessibilityRole="alert">
                        <Text style={styles.title}>{state.title}</Text>
                        {state.message ? (
                            <Text style={styles.message}>{state.message}</Text>
                        ) : null}
                        <View style={styles.actions}>
                            {state.buttons.map((button, index) => (
                                <TouchableOpacity
                                    key={`${button.text}-${index}`}
                                    style={[
                                        styles.button,
                                        button.style === "cancel" &&
                                            styles.buttonCancel,
                                    ]}
                                    onPress={() => handlePress(button)}
                                    accessibilityRole="button"
                                    accessibilityLabel={button.text}
                                >
                                    <Text
                                        style={[
                                            styles.buttonText,
                                            button.style === "cancel" &&
                                                styles.buttonTextCancel,
                                        ]}
                                    >
                                        {button.text}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                )}
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: Colors.overlayScrim,
        padding: Spacing.xl,
    },
    card: {
        width: "100%",
        maxWidth: 340,
        backgroundColor: Colors.canvas,
        borderRadius: BorderRadius.lg,
        padding: Spacing.lg,
        gap: Spacing.xs,
    },
    title: {
        fontSize: FontSize.bodyLg,
        fontFamily: FontFamily.heading,
        color: Colors.ink,
        textAlign: "center",
    },
    message: {
        fontSize: FontSize.bodyXs,
        color: Colors.inkSubtle,
        textAlign: "center",
        textTransform: "uppercase",
        marginBottom: Spacing.sm,
    },
    actions: {
        gap: Spacing.sm,
    },
    button: {
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.pill,
        padding: Spacing.sm,
        alignItems: "center",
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
        color: Colors.inkSecondary,
    },
});
