import { ReactNode } from "react";
import { Modal, StyleSheet, TouchableOpacity } from "react-native";
import { Colors, Spacing } from "../../constants/theme";

type Props = {
    visible: boolean;
    onClose: () => void;
    children: ReactNode;
    /** Space around the card, controlling how wide it reads on tablets. */
    inset?: number;
};

/**
 * Small centered fade-in card with a tap-outside-to-close backdrop.
 * Shared scaffolding for one-glance info popups
 * (BadgeDetailModal, CellDetailModal, JokerInfoModal, …)
 */
export function CenteredModal({
    visible,
    onClose,
    children,
    inset = Spacing.xl,
}: Readonly<Props>) {
    return (
        <Modal
            visible={visible}
            animationType="fade"
            transparent
            onRequestClose={onClose}
            accessibilityViewIsModal
            statusBarTranslucent
        >
            <TouchableOpacity
                style={[styles.overlay, { padding: inset }]}
                activeOpacity={1}
                onPress={onClose}
                accessibilityLabel="Fermer"
                accessibilityRole="button"
            >
                <TouchableOpacity activeOpacity={1} style={styles.cardWrapper}>
                    {children}
                </TouchableOpacity>
            </TouchableOpacity>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: `${Colors.overlayScrim}66`,
        alignItems: "center",
        justifyContent: "center",
    },
    cardWrapper: {
        width: "100%",
    },
});
