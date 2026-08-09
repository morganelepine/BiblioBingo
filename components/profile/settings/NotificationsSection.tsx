import { Platform, StyleSheet, View, Text } from "react-native";
import { Colors, FontSize } from "../../../constants/theme";
import { useEnableNotifications } from "../../../hooks/profile/useEnableNotifications";
import { useUpdateNotificationsEnabled } from "../../../hooks/profile/useProfile";
import { PreferenceSwitch } from "../../ui/PreferenceSwitch";
import { SectionCard } from "../sections/SectionCard";

interface Props {
    enabled?: boolean;
}

export function NotificationsSection({ enabled }: Readonly<Props>) {
    const updateNotificationsEnabled = useUpdateNotificationsEnabled();
    const enableNotifications = useEnableNotifications();

    if (Platform.OS === "ios") return null;

    async function handleToggle(next: boolean) {
        if (!next) {
            await updateNotificationsEnabled.mutateAsync({ enabled: false });
            return;
        }

        await enableNotifications.enable();
    }

    return (
        <SectionCard
            label="Notifications"
            accessibilityLabel="Rappels de complétion de grille"
        >
            <View style={styles.row}>
                <Text
                    style={styles.value}
                    accessibilityLabel="Recevoir des rappels pour compléter ma grille"
                >
                    Recevoir un rappel m'encourageant à&nbsp;compléter ma grille
                    (un par mois maximum)
                </Text>
                <PreferenceSwitch
                    value={!!enabled}
                    onValueChange={handleToggle}
                    disabled={
                        updateNotificationsEnabled.isPending ||
                        enableNotifications.isPending
                    }
                    accessibilityLabel="Activer les rappels pour compléter ma grille"
                />
            </View>
        </SectionCard>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    value: {
        fontSize: FontSize.bodyXs,
        color: Colors.ink,
        flex: 1,
    },
});
