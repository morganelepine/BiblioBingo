import AsyncStorage from "@react-native-async-storage/async-storage";

// A guest can grant OS notification permission during onboarding
// and before any account exists to save the resulting Expo // push token against.
// Held here until the next SIGNED_IN event // (useAuth.ts's applyPendingPushToken),
// which writes it to the new profile and clears it.
const STORAGE_KEY = "pending_push_token";

export async function savePendingPushToken(token: string): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEY, token);
}

export async function getPendingPushToken(): Promise<string | null> {
    return AsyncStorage.getItem(STORAGE_KEY);
}

export async function clearPendingPushToken(): Promise<void> {
    await AsyncStorage.removeItem(STORAGE_KEY);
}
