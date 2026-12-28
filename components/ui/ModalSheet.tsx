import { ReactNode } from "react";
import {
    Animated,
    Modal,
    Pressable,
    StyleSheet,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BackLink } from "./BackLink";
import { Text } from "./Text";
import { BorderRadius, Colors, FontSize, Spacing } from "../../constants/theme";
import { useKeyboardHeight } from "../../hooks/useKeyboardHeight";

type Props = {
    visible: boolean;
    onClose: () => void;
    /** Goes back to the window this one was opened from. */
    onBack?: () => void;
    children: ReactNode;
    footer?: ReactNode;
    testID?: string;
    addCloseButton?: boolean;
    /** Once the sheet is on screen: the moment a field can take the focus. */
    onShow?: () => void;
};

export function ModalSheet({
    visible,
    onClose,
    onBack,
    children,
    footer,
    testID,
    addCloseButton = true,
    onShow,
}: Readonly<Props>) {
    const insets = useSafeAreaInsets();
    const keyboardHeight = useKeyboardHeight();

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
            onShow={onShow}
            testID={testID}
            accessibilityViewIsModal
            statusBarTranslucent
        >
            <View style={styles.overlay}>
                <Pressable
                    style={StyleSheet.absoluteFill}
                    onPress={onClose}
                    accessibilityLabel="Fermer la fenêtre"
                    accessibilityRole="button"
                />
                <Animated.View
                    style={[styles.sheet, { paddingBottom: keyboardHeight }]}
                >
                    {onBack && (
                        <BackLink
                            label="Retour"
                            accessibilityLabel="Revenir à l'étape précédente"
                            onPress={onBack}
                        />
                    )}
                    {children}
                    {addCloseButton && (
                        <View
                            style={[
                                styles.footerContainer,
                                { paddingBottom: Spacing.xs + insets.bottom },
                            ]}
                        >
                            {footer}
                            <TouchableOpacity
                                style={styles.closeButton}
                                onPress={onClose}
                                accessibilityRole="button"
                                accessibilityLabel="Fermer"
                            >
                                <Text style={styles.closeText}>Fermer</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </Animated.View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: "flex-end",
        backgroundColor: Colors.overlayScrim,
    },
    sheet: {
        backgroundColor: Colors.canvas,
        borderTopLeftRadius: BorderRadius.sm,
        borderTopRightRadius: BorderRadius.sm,
        maxHeight: "90%",
        paddingTop: Spacing.lg,
    },
    footerContainer: {
        padding: Spacing.lg,
        borderTopWidth: 1,
        borderTopColor: Colors.hairline,
        gap: Spacing.sm,
    },
    closeButton: {
        borderRadius: BorderRadius.pill,
        paddingBottom: Spacing.sm,
        alignItems: "center",
    },
    closeText: {
        fontSize: FontSize.caption,
        color: Colors.inkMuted,
        textTransform: "uppercase",
        letterSpacing: 0.4,
    },
});
