import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

/**
 * Without this, Expo silently drops the native alert/sound for notifications
 * received while the app is in the foreground — the JS listener still fires,
 * but nothing is shown on screen. Must run once at app startup.
 */
export function configureNotificationHandler(): void {
    Notifications.setNotificationHandler({
        handleNotification: async () => ({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: false,
            shouldSetBadge: false,
        }),
    });
}

export type PushRegistrationResult =
    | { status: "granted"; token: string }
    | { status: "denied" }
    | { status: "unsupported" };

/**
 * Requests notification permission (if not already decided) and returns an
 * Expo push token. Push tokens require a physical device and an EAS
 * project id — both Android emulators/iOS simulators and Expo Go builds
 * without a dev client will report "unsupported".
 */
export async function registerForPushNotificationsAsync(): Promise<PushRegistrationResult> {
    if (Platform.OS === "web" || !Device.isDevice) {
        return { status: "unsupported" };
    }

    if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("default", {
            name: "default",
            importance: Notifications.AndroidImportance.DEFAULT,
        });
    }

    const { status: existingStatus } =
        await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    if (finalStatus !== "granted") {
        return { status: "denied" };
    }

    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    if (!projectId) {
        return { status: "unsupported" };
    }

    const { data: token } = await Notifications.getExpoPushTokenAsync({
        projectId,
    });

    return { status: "granted", token };
}
