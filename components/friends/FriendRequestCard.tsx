import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontWeight,
    Spacing,
} from "../../constants/theme";
import { PublicProfile } from "../../types";

type Props = {
    profile: PublicProfile;
    onAccept?: () => void;
    onDecline: () => void;
    declineAccessibilityLabel: string;
    color?: string;
};

export function FriendRequestCard({
    profile,
    onAccept,
    onDecline,
    declineAccessibilityLabel,
    color = Colors.surfaceSoft,
}: Readonly<Props>) {
    return (
        <View style={[styles.card, { backgroundColor: color }]}>
            <Text style={styles.username}>@{profile.username}</Text>
            <View style={styles.actions}>
                {onAccept && (
                    <TouchableOpacity
                        style={styles.acceptButton}
                        onPress={onAccept}
                        accessibilityRole="button"
                        accessibilityLabel={`Accepter la demande de @${profile.username}`}
                    >
                        <Ionicons
                            name="checkmark"
                            size={16}
                            color={Colors.onPrimary}
                        />
                    </TouchableOpacity>
                )}
                <TouchableOpacity
                    style={styles.declineButton}
                    onPress={onDecline}
                    accessibilityRole="button"
                    accessibilityLabel={declineAccessibilityLabel}
                >
                    <Ionicons name="close" size={16} color={Colors.inkMuted} />
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: Colors.surfaceSoft,
        borderRadius: BorderRadius.md,
        padding: Spacing.sm,
        marginBottom: Spacing.xs,
    },
    username: {
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
    },
    actions: {
        flexDirection: "row",
        gap: Spacing.xs,
    },
    acceptButton: {
        width: 32,
        height: 32,
        borderRadius: BorderRadius.full,
        backgroundColor: Colors.ink,
        alignItems: "center",
        justifyContent: "center",
    },
    declineButton: {
        width: 32,
        height: 32,
        borderRadius: BorderRadius.full,
        backgroundColor: Colors.canvas,
        alignItems: "center",
        justifyContent: "center",
    },
});
