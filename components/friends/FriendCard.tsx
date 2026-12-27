import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../ui/Text";
import {
    BorderRadius,
    Colors,
    FontSize,
    FontWeight,
    Spacing,
    pickBlockColor,
} from "../../constants/theme";
import { PublicProfile } from "../../types";

type Props = {
    profile: PublicProfile;
    onPress: (profile: PublicProfile) => void;
    onRemove?: (profile: PublicProfile) => void;
};

export function FriendCard({ profile, onPress, onRemove }: Readonly<Props>) {
    const accent = pickBlockColor(profile.id);

    return (
        <TouchableOpacity
            style={styles.card}
            onPress={() => onPress(profile)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={`Voir les lectures de @${profile.username}`}
        >
            <View style={[styles.avatar, { backgroundColor: accent }]}>
                <Text style={styles.avatarText}>
                    {profile.username.charAt(0).toUpperCase()}
                </Text>
            </View>
            <Text style={styles.username}>@{profile.username}</Text>
            {onRemove && (
                <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => onRemove(profile)}
                    accessibilityRole="button"
                    accessibilityLabel={`Retirer @${profile.username} de tes ami·e·s`}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                    <Ionicons
                        name="trash-outline"
                        size={16}
                        color={Colors.inkFaint}
                    />
                </TouchableOpacity>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: Colors.canvas,
        flexDirection: "row",
        alignItems: "center",
        gap: Spacing.sm,
        borderWidth: 1,
        borderColor: Colors.hairline,
        borderRadius: BorderRadius.md,
        padding: Spacing.sm,
        marginBottom: Spacing.xs,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: BorderRadius.full,
        alignItems: "center",
        justifyContent: "center",
    },
    avatarText: {
        fontSize: FontSize.body,
        fontWeight: FontWeight.bold,
        color: Colors.ink,
    },
    username: {
        flex: 1,
        fontSize: FontSize.bodySm,
        fontWeight: FontWeight.semibold,
        color: Colors.ink,
    },
    removeButton: {
        padding: Spacing.xxs,
    },
});
