import { ReactNode } from "react";
import {
    Animated,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    Spacing,
} from "../../constants/theme";
import { useKeyboardHeight } from "../../hooks/useKeyboardHeight";

type Props = {
    visible: boolean;
    onClose: () => void;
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
        backgroundColor: "rgba(0,0,0,0.45)",
    },
    sheet: {
        backgroundColor: Colors.canvas,
        borderTopLeftRadius: BorderRadius.xl,
        borderTopRightRadius: BorderRadius.xl,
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
        fontFamily: FontFamily.mono,
        fontSize: FontSize.caption,
        color: Colors.inkMuted,
        textTransform: "uppercase",
        letterSpacing: 0.4,
    },
});
