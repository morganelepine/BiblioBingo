import { AppAlert } from "../../lib/appAlert";
import { registerForPushNotificationsAsync } from "../../lib/notifications";
import { useUpdateNotificationsEnabled } from "./useProfile";

/**
 * Requests OS push permission and, if granted, saves the token and flips
 * notifications_enabled on the profile. Shared between the profile toggle
 * and the onboarding CTA so the denied/unsupported messaging stays in sync.
 */
export function useEnableNotifications() {
    const updateNotificationsEnabled = useUpdateNotificationsEnabled();

    async function enable(): Promise<boolean> {
        const result = await registerForPushNotificationsAsync();
        if (result.status === "granted") {
            await updateNotificationsEnabled.mutateAsync({
                enabled: true,
                expoPushToken: result.token,
            });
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
