import { ReactNode } from "react";
import {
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

type Props = {
    visible: boolean;
    onClose: () => void;
    children: ReactNode;
    footer?: ReactNode;
    testID?: string;
    addCloseButton?: boolean;
};

export function ModalSheet({
    visible,
    onClose,
    children,
    footer,
    testID,
    addCloseButton = true,
}: Readonly<Props>) {
    const insets = useSafeAreaInsets();

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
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
                <View style={styles.sheet}>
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
                </View>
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
        paddingBottom: Spacing.xs,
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
