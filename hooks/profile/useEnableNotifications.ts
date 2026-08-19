import { AppAlert } from "../../lib/appAlert";
import { registerForPushNotificationsAsync } from "../../lib/notifications";
import { savePendingPushToken } from "../../lib/pendingPushToken";
import { useAuth } from "../useAuth";
import { useUpdateNotificationsEnabled } from "./useProfile";

export function useEnableNotifications() {
    const { session } = useAuth();
    const updateNotificationsEnabled = useUpdateNotificationsEnabled();

    async function enable(): Promise<boolean> {
        const result = await registerForPushNotificationsAsync();
        if (result.status === "granted") {
            if (session) {
                await updateNotificationsEnabled.mutateAsync({
                    enabled: true,
                    expoPushToken: result.token,
                });
            } else {
                await savePendingPushToken(result.token);
            }
            return true;
        }

        if (result.status === "denied") {
            AppAlert.alert(
                "Notifications désactivées",
                "Autorise les notifications pour BiblioBingo dans les réglages de ton appareil pour recevoir des rappels.",
            );
        } else {
            AppAlert.alert(
                "Indisponible",
                "Les notifications ne sont pas disponibles sur cet appareil.",
            );
        }
        return false;
    }

    return { enable, isPending: updateNotificationsEnabled.isPending };
}
