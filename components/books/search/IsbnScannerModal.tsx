import { useRef } from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
    CameraView,
    useCameraPermissions,
    BarcodeScanningResult,
} from "expo-camera";
import { Ionicons } from "@expo/vector-icons";
import {
    BorderRadius,
    Colors,
    FontFamily,
    FontSize,
    FontWeight,
    Spacing,
} from "../../../constants/theme";

interface IsbnScannerModalProps {
    visible: boolean;
    onClose: () => void;
    onScanned: (isbn: string) => void;
}

export function IsbnScannerModal({
    visible,
    onClose,
    onScanned,
}: Readonly<IsbnScannerModalProps>) {
    const [permission, requestPermission] = useCameraPermissions();
    const hasScanned = useRef(false);

    function handleBarcodeScanned({ data }: BarcodeScanningResult) {
        if (hasScanned.current) return;
        hasScanned.current = true;
        onScanned(data);
    }

    function handleShow() {
        hasScanned.current = false;
        if (!permission?.granted) requestPermission();
    }

    return (
        <Modal
            visible={visible}
            animationType="slide"
            onRequestClose={onClose}
            onShow={handleShow}
            accessibilityViewIsModal
            statusBarTranslucent
        >
            <View style={styles.container}>
                {permission?.granted ? (
                    <CameraView
                        style={StyleSheet.absoluteFill}
                        facing="back"
                        barcodeScannerSettings={{ barcodeTypes: ["ean13"] }}
                        onBarcodeScanned={handleBarcodeScanned}
                        accessible={false}
                    />
                ) : (
                    <View style={styles.permissionFallback}>
                        <Text style={styles.permissionText}>
                            {permission?.canAskAgain === false
                                ? "Autorisation caméra refusée. Active-la dans les réglages de ton téléphone pour scanner un code-barre."
                                : "BiblioBingo a besoin de la caméra pour scanner un code-barre ISBN."}
                        </Text>
                        {permission?.canAskAgain !== false && (
                            <TouchableOpacity
                                style={styles.permissionButton}
                                onPress={requestPermission}
                                accessibilityRole="button"
                                accessibilityLabel="Autoriser la caméra"
                            >
                                <Text style={styles.permissionButtonText}>
                                    Autoriser la caméra
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>
                )}

                {permission?.granted && (
                    <View style={styles.overlay} pointerEvents="none">
                        <View style={styles.frame} />
                        <Text style={styles.instructions}>
                            Vise le code-barre au dos du&nbsp;livre
                        </Text>
                    </View>
                )}

                <TouchableOpacity
                    style={styles.closeButton}
                    onPress={onClose}
                    accessibilityRole="button"
                    accessibilityLabel="Fermer le scanner"
                >
                    <Ionicons name="close" size={26} color={Colors.canvas} />
                </TouchableOpacity>
            </View>
        </Modal>
    );
}

const FRAME_SIZE = 260;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.ink,
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        alignItems: "center",
        justifyContent: "center",
        gap: Spacing.lg,
    },
    frame: {
        width: FRAME_SIZE,
        height: FRAME_SIZE * 0.6,
        borderWidth: 2,
        borderColor: Colors.canvas,
        borderRadius: BorderRadius.md,
    },
    instructions: {
        fontFamily: FontFamily.mono,
        fontSize: FontSize.bodyXs,
        color: Colors.canvas,
        textTransform: "uppercase",
        letterSpacing: 0.6,
        textAlign: "center",
        paddingHorizontal: Spacing.xl,
    },
    closeButton: {
        position: "absolute",
        top: Spacing.xxl,
        right: Spacing.lg,
        width: 44,
        height: 44,
        borderRadius: BorderRadius.pill,
        backgroundColor: `${Colors.ink}99`,
        alignItems: "center",
        justifyContent: "center",
    },
    permissionFallback: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: Spacing.lg,
        paddingHorizontal: Spacing.xl,
    },
    permissionText: {
        fontSize: FontSize.body,
        color: Colors.canvas,
        textAlign: "center",
    },
    permissionButton: {
        backgroundColor: Colors.primary,
        borderRadius: BorderRadius.pill,
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.lg,
    },
    permissionButtonText: {
        color: Colors.onPrimary,
        fontSize: FontSize.button,
        fontWeight: FontWeight.semibold,
    },
});
